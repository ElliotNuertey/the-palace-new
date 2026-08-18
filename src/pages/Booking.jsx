import { useEffect, useMemo, useState } from "react";

import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router";

import {
  getFacilities,
  getRooms,
} from "../services/firestoreService";

import {
  createBooking,
} from "../services/bookingService";

import {
  checkResourceAvailability,
} from "../services/availabilityService";

import {
  getRoomPrice,
  getFacilityPrice,
  calculateDeposit,
  calculateBalance,
} from "../services/pricingService";

function calculateDateDifference(
  startDate,
  endDate,
) {
  if (!startDate || !endDate) {
    return 0;
  }

  const start = new Date(
    `${startDate}T00:00:00`,
  );

  const end = new Date(
    `${endDate}T00:00:00`,
  );

  const difference =
    end.getTime() - start.getTime();

  return Math.ceil(
    difference /
      (1000 * 60 * 60 * 24),
  );
}

function addOneDay(dateString) {
  const date = new Date(
    `${dateString}T00:00:00`,
  );

  date.setDate(
    date.getDate() + 1,
  );

  return date
    .toISOString()
    .split("T")[0];
}

function Booking() {
  const navigate = useNavigate();

  const [searchParams] =
    useSearchParams();

  const roomFromUrl =
    searchParams.get("room");

  const facilityFromUrl =
    searchParams.get("facility");

  const [rooms, setRooms] =
    useState([]);

  const [facilities, setFacilities] =
    useState([]);

  const [
    loadingResources,
    setLoadingResources,
  ] = useState(true);

  const [
    loadingError,
    setLoadingError,
  ] = useState("");

  const [formData, setFormData] =
    useState({
      bookingType: roomFromUrl
        ? "room"
        : facilityFromUrl
          ? "facility"
          : "room",

      resourceId:
        roomFromUrl ||
        facilityFromUrl ||
        "",

      checkIn: "",
      checkOut: "",

      guests: 1,

      customerName: "",
      phone: "",
      email: "",

      customerNotes: "",
    });

  const [
    availability,
    setAvailability,
  ] = useState({
    status: "idle",
    available: false,
    message: "",
  });

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  const [error, setError] =
    useState("");

  /*
  |--------------------------------------------------------------------------
  | Load rooms and facilities
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    async function loadResources() {
      try {
        setLoadingResources(true);
        setLoadingError("");

        const [
          roomsData,
          facilitiesData,
        ] = await Promise.all([
          getRooms(),
          getFacilities(),
        ]);

        setRooms(roomsData);
        setFacilities(
          facilitiesData,
        );

        /*
         * When a room/facility was passed in
         * the URL, make sure that exact ID
         * remains selected.
         */

        if (roomFromUrl) {
          const exists =
            roomsData.some(
              (room) =>
                room.id ===
                roomFromUrl,
            );

          if (exists) {
            setFormData(
              (previous) => ({
                ...previous,

                bookingType:
                  "room",

                resourceId:
                  roomFromUrl,
              }),
            );
          }
        } else if (
          facilityFromUrl
        ) {
          const exists =
            facilitiesData.some(
              (facility) =>
                facility.id ===
                facilityFromUrl,
            );

          if (exists) {
            setFormData(
              (previous) => ({
                ...previous,

                bookingType:
                  "facility",

                resourceId:
                  facilityFromUrl,
              }),
            );
          }
        } else if (
          roomsData.length > 0
        ) {
          setFormData(
            (previous) => ({
              ...previous,

              bookingType:
                "room",

              resourceId:
                roomsData[0].id,
            }),
          );
        }
      } catch (err) {
        console.error(
          "Booking resources error:",
          err,
        );

        setLoadingError(
          "We couldn't load the booking options right now.",
        );
      } finally {
        setLoadingResources(false);
      }
    }

    loadResources();
  }, [
    roomFromUrl,
    facilityFromUrl,
  ]);

  /*
  |--------------------------------------------------------------------------
  | Current resources
  |--------------------------------------------------------------------------
  */

  const resources =
    formData.bookingType ===
    "room"
      ? rooms
      : facilities;

  /*
  |--------------------------------------------------------------------------
  | Selected resource
  |--------------------------------------------------------------------------
  */

  const selectedResource =
    useMemo(() => {
      return resources.find(
        (resource) =>
          resource.id ===
          formData.resourceId,
      );
    }, [
      resources,
      formData.resourceId,
    ]);

  /*
  |--------------------------------------------------------------------------
  | Duration
  |--------------------------------------------------------------------------
  */

  const dateDifference =
    calculateDateDifference(
      formData.checkIn,
      formData.checkOut,
    );

  const durationUnits =
    formData.bookingType ===
    "room"
      ? dateDifference
      : formData.checkIn &&
          formData.checkOut
        ? dateDifference < 0
          ? 0
          : dateDifference + 1
        : 0;

  /*
  |--------------------------------------------------------------------------
  | PRICE
  |--------------------------------------------------------------------------
  |
  | IMPORTANT:
  | This explicitly reads pricePerNight
  | for rooms and price for facilities.
  |--------------------------------------------------------------------------
  */

  let unitPrice = 0;

  if (selectedResource) {
    if (
      formData.bookingType ===
      "room"
    ) {
      unitPrice =
        getRoomPrice(
          selectedResource,
        );
    } else {
      unitPrice =
        getFacilityPrice(
          selectedResource,
        );
    }
  }

  /*
  |--------------------------------------------------------------------------
  | TOTALS
  |--------------------------------------------------------------------------
  */

  const totalAmount =
    unitPrice > 0 &&
    durationUnits > 0
      ? unitPrice *
        durationUnits
      : 0;

  const depositAmount =
    calculateDeposit(
      totalAmount,
    );

  const balanceAmount =
    calculateBalance(
      totalAmount,
      depositAmount,
    );

  /*
  |--------------------------------------------------------------------------
  | Capacity
  |--------------------------------------------------------------------------
  */

  const maxGuests =
    selectedResource?.maxGuests ??
    selectedResource?.capacity ??
    1;

  /*
  |--------------------------------------------------------------------------
  | Availability
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    let cancelled = false;

    async function checkAvailability() {
      if (
        !formData.resourceId ||
        !formData.checkIn ||
        !formData.checkOut
      ) {
        setAvailability({
          status: "idle",
          available: false,
          message: "",
        });

        return;
      }

      const validDateRange =
        formData.bookingType ===
        "room"
          ? dateDifference > 0
          : dateDifference >= 0;

      if (!validDateRange) {
        setAvailability({
          status:
            "unavailable",

          available: false,

          message:
            formData.bookingType ===
            "room"
              ? "Check-out must be after check-in."
              : "The end date cannot be before the start date.",
        });

        return;
      }

      setAvailability({
        status:
          "checking",

        available: false,

        message: "",
      });

      try {
        const result =
          await checkResourceAvailability(
            {
              resourceId:
                formData.resourceId,

              bookingType:
                formData.bookingType,

              checkIn:
                formData.checkIn,

              checkOut:
                formData.checkOut,
            },
          );

        if (cancelled) {
          return;
        }

        setAvailability({
          status:
            result.available
              ? "available"
              : "unavailable",

          available:
            result.available,

          message:
            result.reason || "",
        });
      } catch (err) {
        console.error(
          "Availability error:",
          err,
        );

        if (cancelled) {
          return;
        }

        setAvailability({
          status: "error",

          available: false,

          message:
            "We couldn't verify availability right now.",
        });
      }
    }

    checkAvailability();

    return () => {
      cancelled = true;
    };
  }, [
    formData.resourceId,
    formData.bookingType,
    formData.checkIn,
    formData.checkOut,
    dateDifference,
  ]);

  /*
  |--------------------------------------------------------------------------
  | Form changes
  |--------------------------------------------------------------------------
  */

  function handleChange(event) {
    const {
      name,
      value,
    } = event.target;

    setError("");

    if (
      name ===
      "bookingType"
    ) {
      const firstResource =
        value === "room"
          ? rooms[0]?.id || ""
          : facilities[0]?.id ||
            "";

      setFormData(
        (previous) => ({
          ...previous,

          bookingType:
            value,

          resourceId:
            firstResource,
        }),
      );

      setAvailability({
        status: "idle",
        available: false,
        message: "",
      });

      return;
    }

    setFormData(
      (previous) => ({
        ...previous,
        [name]: value,
      }),
    );

    if (
      name === "resourceId" ||
      name === "checkIn" ||
      name === "checkOut"
    ) {
      setAvailability({
        status:
          "checking",

        available: false,

        message: "",
      });
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Validation
  |--------------------------------------------------------------------------
  */

  function validateForm() {
    if (!selectedResource) {
      return "Please select a room or facility.";
    }

    if (
      !unitPrice ||
      unitPrice <= 0
    ) {
      return "The selected room or facility does not have a valid price.";
    }

    if (!formData.checkIn) {
      return "Please select a start date.";
    }

    if (!formData.checkOut) {
      return "Please select an end date.";
    }

    if (
      formData.bookingType ===
        "room" &&
      dateDifference <= 0
    ) {
      return "For a room, check-out must be after check-in.";
    }

    if (
      formData.bookingType ===
        "facility" &&
      dateDifference < 0
    ) {
      return "The end date cannot be before the start date.";
    }

    if (
      Number(formData.guests) <
      1
    ) {
      return "At least one guest is required.";
    }

    if (
      Number(formData.guests) >
      Number(maxGuests)
    ) {
      return `This booking allows a maximum of ${maxGuests} guests.`;
    }

    if (
      !formData.customerName.trim()
    ) {
      return "Please enter your full name.";
    }

    if (
      !formData.phone.trim()
    ) {
      return "Please enter your phone number.";
    }

    if (
      !formData.email.trim()
    ) {
      return "Please enter your email address.";
    }

    if (!durationUnits) {
      return "Please enter valid booking dates.";
    }

    if (
      !availability.available
    ) {
      return (
        availability.message ||
        "This resource is not available for the selected dates."
      );
    }

    return "";
  }

  /*
  |--------------------------------------------------------------------------
  | Submit
  |--------------------------------------------------------------------------
  */

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    const validationError =
      validateForm();

    if (validationError) {
      setError(
        validationError,
      );

      return;
    }

    setSubmitting(true);

    try {
      const finalAvailability =
        await checkResourceAvailability(
          {
            resourceId:
              selectedResource.id,

            bookingType:
              formData.bookingType,

            checkIn:
              formData.checkIn,

            checkOut:
              formData.checkOut,
          },
        );

      if (
        !finalAvailability.available
      ) {
        setAvailability({
          status:
            "unavailable",

          available: false,

          message:
            finalAvailability.reason,
        });

        setError(
          finalAvailability.reason ||
            "Those dates are no longer available.",
        );

        return;
      }

      const endDateExclusive =
        formData.bookingType ===
        "room"
          ? formData.checkOut
          : addOneDay(
              formData.checkOut,
            );

      const booking =
        await createBooking({
          customerName:
            formData.customerName,

          phone:
            formData.phone,

          email:
            formData.email,

          bookingType:
            formData.bookingType,

          resourceId:
            selectedResource.id,

          resourceName:
            selectedResource.name,

          checkIn:
            formData.checkIn,

          checkOut:
            formData.checkOut,

          endDateExclusive,

          guests:
            Number(
              formData.guests,
            ),

          durationUnits,

          totalAmount,

          depositAmount,

          balanceAmount,

          customerNotes:
            formData.customerNotes,
        });

      const confirmationData =
        {
          id: booking.id,

          customerName:
            formData.customerName,

          phone:
            formData.phone,

          email:
            formData.email,

          bookingType:
            formData.bookingType,

          resourceId:
            selectedResource.id,

          resourceName:
            selectedResource.name,

          checkIn:
            formData.checkIn,

          checkOut:
            formData.checkOut,

          guests:
            Number(
              formData.guests,
            ),

          durationUnits,

          unitPrice,

          totalAmount,

          depositAmount,

          balanceAmount,

          bookingStatus:
            "pending",

          paymentStatus:
            "unpaid",
        };

      localStorage.setItem(
        "palaceLastBooking",
        JSON.stringify(
          confirmationData,
        ),
      );

      navigate(
        `/booking-confirmation?bookingId=${booking.id}`,
      );
    } catch (err) {
      console.error(
        "Booking submission error:",
        err,
      );

      if (
        err.code ===
        "permission-denied"
      ) {
        setError(
          "Your booking could not be submitted. Please contact The Palace New.",
        );
      } else {
        setError(
          err.message ||
            "Unable to submit your booking.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Loading
  |--------------------------------------------------------------------------
  */

  if (
    loadingResources
  ) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5">
        <p className="text-slate-600">
          Loading booking options...
        </p>
      </main>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Error
  |--------------------------------------------------------------------------
  */

  if (loadingError) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5">
        <div className="max-w-lg text-center">
          <h1 className="text-3xl font-bold text-[#142d4c]">
            Booking unavailable
          </h1>

          <p className="mt-4 text-slate-600">
            {loadingError}
          </p>

          <Link
            to="/"
            className="mt-6 inline-flex rounded-full bg-[#142d4c] px-6 py-3 font-semibold text-white"
          >
            Back Home
          </Link>
        </div>
      </main>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | UI
  |--------------------------------------------------------------------------
  */

  return (
    <main className="bg-slate-50 py-14 md:py-20">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#f95959]">
            Reservations
          </p>

          <h1 className="mt-3 text-5xl font-bold text-[#142d4c]">
            Make a Booking
          </h1>

          <p className="mt-5 text-lg leading-8 text-slate-600">
            Choose your space and dates to check availability before submitting
            your request.
          </p>
        </div>

        {error && (
          <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]"
        >
          <div className="rounded-3xl bg-white p-6 shadow-sm md:p-8">
            <h2 className="text-2xl font-bold text-[#142d4c]">
              Booking details
            </h2>

            <div className="mt-7 grid gap-6">
              {/* TYPE */}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  What would you like to book?
                </label>

                <select
                  name="bookingType"
                  value={
                    formData.bookingType
                  }
                  onChange={
                    handleChange
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#142d4c]"
                >
                  <option value="room">
                    Room
                  </option>

                  <option value="facility">
                    Facility
                  </option>
                </select>
              </div>

              {/* RESOURCE */}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Select{" "}
                  {formData.bookingType ===
                  "room"
                    ? "room"
                    : "facility"}
                </label>

                <select
                  name="resourceId"
                  value={
                    formData.resourceId
                  }
                  onChange={
                    handleChange
                  }
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#142d4c]"
                >
                  {resources.map(
                    (resource) => (
                      <option
                        key={
                          resource.id
                        }
                        value={
                          resource.id
                        }
                      >
                        {
                          resource.name
                        }
                      </option>
                    ),
                  )}
                </select>
              </div>

              {/* RESOURCE SUMMARY */}

              {selectedResource && (
                <div className="rounded-2xl bg-slate-50 p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-bold text-[#142d4c]">
                        {
                          selectedResource.name
                        }
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Capacity:{" "}
                        {maxGuests}{" "}
                        guests
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xl font-bold text-[#142d4c]">
                        GHS{" "}
                        {unitPrice.toLocaleString(
                          "en-GH",
                        )}
                      </p>

                      <p className="text-sm text-slate-500">
                        per{" "}
                        {formData.bookingType ===
                        "room"
                          ? "night"
                          : "day"}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* DATES */}

              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    {formData.bookingType ===
                    "room"
                      ? "Check-in"
                      : "Start date"}
                  </label>

                  <input
                    type="date"
                    name="checkIn"
                    value={
                      formData.checkIn
                    }
                    onChange={
                      handleChange
                    }
                    min={
                      new Date()
                        .toISOString()
                        .split("T")[0]
                    }
                    required
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    {formData.bookingType ===
                    "room"
                      ? "Check-out"
                      : "End date"}
                  </label>

                  <input
                    type="date"
                    name="checkOut"
                    value={
                      formData.checkOut
                    }
                    onChange={
                      handleChange
                    }
                    min={
                      formData.checkIn ||
                      new Date()
                        .toISOString()
                        .split("T")[0]
                    }
                    required
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
                  />
                </div>
              </div>

              {/* AVAILABILITY */}

              {availability.status !==
                "idle" && (
                <div
                  className={`rounded-2xl border p-5 ${
                    availability.status ===
                    "available"
                      ? "border-green-200 bg-green-50"
                      : availability.status ===
                          "checking"
                        ? "border-blue-200 bg-blue-50"
                        : "border-red-200 bg-red-50"
                  }`}
                >
                  {availability.status ===
                    "checking" && (
                    <div className="flex items-center gap-3">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />

                      <p className="text-sm font-semibold text-blue-700">
                        Checking
                        availability...
                      </p>
                    </div>
                  )}

                  {availability.status ===
                    "available" && (
                    <>
                      <p className="font-bold text-green-700">
                        ✓ Available
                      </p>

                      <p className="mt-1 text-sm text-green-700">
                        This resource is currently available for the selected dates.
                      </p>
                    </>
                  )}

                  {availability.status ===
                    "unavailable" && (
                    <>
                      <p className="font-bold text-red-700">
                        ✕ Not available
                      </p>

                      <p className="mt-1 text-sm text-red-700">
                        {availability.message ||
                          "Please choose different dates."}
                      </p>
                    </>
                  )}

                  {availability.status ===
                    "error" && (
                    <>
                      <p className="font-bold text-red-700">
                        Unable to check
                        availability
                      </p>

                      <p className="mt-1 text-sm text-red-700">
                        {
                          availability.message
                        }
                      </p>
                    </>
                  )}
                </div>
              )}

              {/* GUESTS */}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Number of guests
                </label>

                <input
                  type="number"
                  name="guests"
                  min="1"
                  max={maxGuests}
                  value={
                    formData.guests
                  }
                  onChange={
                    handleChange
                  }
                  required
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Maximum capacity:{" "}
                  {maxGuests} guests
                </p>
              </div>

              {/* CUSTOMER */}

              <div className="border-t border-slate-200 pt-8">
                <h2 className="text-2xl font-bold text-[#142d4c]">
                  Your details
                </h2>

                <div className="mt-6 grid gap-6">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Full name
                    </label>

                    <input
                      type="text"
                      name="customerName"
                      value={
                        formData.customerName
                      }
                      onChange={
                        handleChange
                      }
                      required
                      placeholder="Your full name"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
                    />
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Phone number
                      </label>

                      <input
                        type="tel"
                        name="phone"
                        value={
                          formData.phone
                        }
                        onChange={
                          handleChange
                        }
                        required
                        placeholder="+233..."
                        className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Email address
                      </label>

                      <input
                        type="email"
                        name="email"
                        value={
                          formData.email
                        }
                        onChange={
                          handleChange
                        }
                        required
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Additional notes
                    </label>

                    <textarea
                      name="customerNotes"
                      value={
                        formData.customerNotes
                      }
                      onChange={
                        handleChange
                      }
                      rows="5"
                      placeholder="Anything else we should know?"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SUMMARY */}

          <aside className="h-fit rounded-3xl bg-[#142d4c] p-7 text-white shadow-sm lg:sticky lg:top-28">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#f95959]">
              Booking summary
            </p>

            <h2 className="mt-3 text-2xl font-bold">
              {selectedResource?.name ||
                "Select an option"}
            </h2>

            <div className="mt-7 space-y-4 border-t border-white/10 pt-6">
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-slate-300">
                  Booking type
                </span>

                <span className="font-semibold capitalize">
                  {
                    formData.bookingType
                  }
                </span>
              </div>

              <div className="flex justify-between gap-4 text-sm">
                <span className="text-slate-300">
                  Price
                </span>

                <span className="font-semibold">
                  GHS{" "}
                  {unitPrice.toLocaleString(
                    "en-GH",
                  )}
                </span>
              </div>

              <div className="flex justify-between gap-4 text-sm">
                <span className="text-slate-300">
                  Duration
                </span>

                <span className="font-semibold">
                  {durationUnits ||
                    0}{" "}
                  {formData.bookingType ===
                  "room"
                    ? durationUnits ===
                      1
                      ? "night"
                      : "nights"
                    : durationUnits ===
                        1
                      ? "day"
                      : "days"}
                </span>
              </div>

              <div className="flex justify-between gap-4 text-sm">
                <span className="text-slate-300">
                  Guests
                </span>

                <span className="font-semibold">
                  {formData.guests}
                </span>
              </div>

              <div className="border-t border-white/10 pt-5">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-300">
                    Total
                  </span>

                  <span className="text-xl font-bold">
                    GHS{" "}
                    {totalAmount.toLocaleString(
                      "en-GH",
                    )}
                  </span>
                </div>

                <div className="mt-3 flex justify-between gap-4 text-sm">
                  <span className="text-slate-300">
                    50% deposit
                  </span>

                  <span className="font-semibold">
                    GHS{" "}
                    {depositAmount.toLocaleString(
                      "en-GH",
                    )}
                  </span>
                </div>

                <div className="mt-3 flex justify-between gap-4 text-sm">
                  <span className="text-slate-300">
                    Balance
                  </span>

                  <span className="font-semibold">
                    GHS{" "}
                    {balanceAmount.toLocaleString(
                      "en-GH",
                    )}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={
                submitting ||
                !selectedResource ||
                !availability.available
              }
              className="mt-8 w-full rounded-full bg-[#f95959] px-6 py-4 font-semibold text-white transition hover:bg-white hover:text-[#142d4c] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? "Submitting..."
                : "Submit Booking Request"}
            </button>

            <p className="mt-4 text-center text-xs leading-5 text-slate-400">
              Availability is checked against confirmed reservations. Your
              booking remains pending until an administrator confirms it.
            </p>
          </aside>
        </form>
      </div>
    </main>
  );
}

export default Booking;
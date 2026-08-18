import { useEffect, useMemo, useState } from "react";

import {
  cancelBooking,
  confirmBooking,
  getBookings,
  rejectBooking,
} from "../../services/bookingService";

function formatMoney(value) {
  return Number(value || 0).toLocaleString(
    "en-GH",
  );
}

function formatDate(dateValue) {
  if (!dateValue) {
    return "-";
  }

  try {
    return new Date(
      `${dateValue}T00:00:00`,
    ).toLocaleDateString("en-GH", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "-";
  }
}

function formatCreatedAt(timestamp) {
  if (!timestamp) {
    return "Recently";
  }

  try {
    return timestamp
      .toDate()
      .toLocaleString("en-GH", {
        dateStyle: "medium",
        timeStyle: "short",
      });
  } catch {
    return "Recently";
  }
}

function statusClasses(status) {
  switch (status) {
    case "confirmed":
      return "bg-green-100 text-green-700";

    case "rejected":
      return "bg-red-100 text-red-700";

    case "cancelled":
      return "bg-slate-100 text-slate-600";

    case "pending":
    default:
      return "bg-amber-100 text-amber-700";
  }
}

function paymentStatusClasses(status) {
  switch (status) {
    case "fully-paid":
      return "bg-green-100 text-green-700";

    case "deposit-paid":
      return "bg-blue-100 text-blue-700";

    case "payment-failed":
      return "bg-red-100 text-red-700";

    case "deposit-unpaid":
      return "bg-amber-100 text-amber-700";

    default:
      return "bg-slate-100 text-slate-600";
  }
}

function AdminBookings() {
  const [bookings, setBookings] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [filter, setFilter] =
    useState("all");

  const [search, setSearch] =
    useState("");

  const [processingId, setProcessingId] =
    useState(null);

  const [selectedBooking, setSelectedBooking] =
    useState(null);

  async function loadBookings() {
    try {
      setLoading(true);
      setError("");

      const data =
        await getBookings();

      setBookings(data);

      if (selectedBooking) {
        const updatedBooking =
          data.find(
            (booking) =>
              booking.id ===
              selectedBooking.id,
          );

        setSelectedBooking(
          updatedBooking || null,
        );
      }
    } catch (err) {
      console.error(err);

      setError(
        "Unable to load bookings.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBookings();
  }, []);

  const filteredBookings =
    useMemo(() => {
      let result = bookings;

      if (filter !== "all") {
        result = result.filter(
          (booking) =>
            booking.bookingStatus ===
            filter,
        );
      }

      const searchValue =
        search.trim().toLowerCase();

      if (searchValue) {
        result = result.filter(
          (booking) =>
            booking.customerName
              ?.toLowerCase()
              .includes(searchValue) ||
            booking.email
              ?.toLowerCase()
              .includes(searchValue) ||
            booking.phone
              ?.toLowerCase()
              .includes(searchValue) ||
            booking.resourceName
              ?.toLowerCase()
              .includes(searchValue) ||
            booking.id
              ?.toLowerCase()
              .includes(searchValue),
        );
      }

      return result;
    }, [
      bookings,
      filter,
      search,
    ]);

  async function handleConfirm(
    bookingId,
  ) {
    if (
      !window.confirm(
        "Confirm this booking? The selected dates will be reserved.",
      )
    ) {
      return;
    }

    try {
      setProcessingId(
        bookingId,
      );

      setError("");
      setSuccess("");

      await confirmBooking(
        bookingId,
      );

      setSuccess(
        "Booking confirmed and the resource dates have been reserved.",
      );

      await loadBookings();
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Unable to confirm booking.",
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleReject(
    bookingId,
  ) {
    if (
      !window.confirm(
        "Reject this booking request?",
      )
    ) {
      return;
    }

    try {
      setProcessingId(
        bookingId,
      );

      setError("");
      setSuccess("");

      await rejectBooking(
        bookingId,
      );

      setSuccess(
        "Booking rejected.",
      );

      await loadBookings();
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Unable to reject booking.",
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleCancel(
    bookingId,
  ) {
    if (
      !window.confirm(
        "Cancel this confirmed booking and release its reserved dates?",
      )
    ) {
      return;
    }

    try {
      setProcessingId(
        bookingId,
      );

      setError("");
      setSuccess("");

      await cancelBooking(
        bookingId,
      );

      setSuccess(
        "Booking cancelled and the resource dates have been released.",
      );

      await loadBookings();
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Unable to cancel booking.",
      );
    } finally {
      setProcessingId(null);
    }
  }

  function closeDetails() {
    setSelectedBooking(null);
  }

  return (
    <div>
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
            Reservations
          </p>

          <h2 className="mt-2 text-3xl font-bold text-[#142d4c]">
            Bookings
          </h2>

          <p className="mt-2 max-w-2xl text-slate-600">
            Review, confirm and manage customer reservations.
          </p>
        </div>

        <button
          type="button"
          onClick={loadBookings}
          className="rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#142d4c] hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>

      {/* MESSAGES */}
      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-6 text-green-700">
          {success}
        </div>
      )}

      {/* FILTERS */}
      <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_auto]">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value,
              )
            }
            placeholder="Search by customer, email, phone, booking or room..."
            className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            ["all", "All"],
            ["pending", "Pending"],
            ["confirmed", "Confirmed"],
            ["rejected", "Rejected"],
            ["cancelled", "Cancelled"],
          ].map(
            ([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() =>
                  setFilter(value)
                }
                className={`rounded-full px-5 py-2.5 text-sm font-semibold ${
                  filter === value
                    ? "bg-[#142d4c] text-white"
                    : "bg-white text-slate-600 hover:bg-slate-100"
                }`}
              >
                {label}
              </button>
            ),
          )}
        </div>
      </div>

      {/* STATS */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Total
          </p>

          <p className="mt-2 text-3xl font-bold text-[#142d4c]">
            {bookings.length}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Pending
          </p>

          <p className="mt-2 text-3xl font-bold text-amber-600">
            {
              bookings.filter(
                (booking) =>
                  booking.bookingStatus ===
                  "pending",
              ).length
            }
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Confirmed
          </p>

          <p className="mt-2 text-3xl font-bold text-green-600">
            {
              bookings.filter(
                (booking) =>
                  booking.bookingStatus ===
                  "confirmed",
              ).length
            }
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Confirmed value
          </p>

          <p className="mt-2 text-2xl font-bold text-[#142d4c]">
            GHS{" "}
            {formatMoney(
              bookings
                .filter(
                  (booking) =>
                    booking.bookingStatus ===
                    "confirmed",
                )
                .reduce(
                  (total, booking) =>
                    total +
                    Number(
                      booking.totalAmount ||
                        0,
                    ),
                  0,
                ),
            )}
          </p>
        </div>
      </div>

      {/* BOOKINGS */}
      <div className="mt-8">
        {loading ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <p className="text-slate-500">
              Loading bookings...
            </p>
          </div>
        ) : filteredBookings.length ===
          0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <h3 className="text-xl font-bold text-[#142d4c]">
              No bookings found
            </h3>

            <p className="mt-2 text-slate-500">
              Try another search or filter.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredBookings.map(
              (booking) => {
                const isProcessing =
                  processingId ===
                  booking.id;

                return (
                  <article
                    key={booking.id}
                    className="overflow-hidden rounded-2xl bg-white shadow-sm"
                  >
                    <div className="p-6">
                      {/* TOP ROW */}
                      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClasses(
                                booking.bookingStatus,
                              )}`}
                            >
                              {
                                booking.bookingStatus
                              }
                            </span>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${paymentStatusClasses(
                                booking.paymentStatus,
                              )}`}
                            >
                              {
                                booking.paymentStatus
                              }
                            </span>
                          </div>

                          <h3 className="mt-3 text-xl font-bold text-[#142d4c]">
                            {
                              booking.resourceName
                            }
                          </h3>

                          <p className="mt-1 text-sm text-slate-500">
                            Booking ID:{" "}
                            {booking.id}
                          </p>
                        </div>

                        <div className="text-left lg:text-right">
                          <p className="text-sm text-slate-500">
                            Booking value
                          </p>

                          <p className="mt-1 text-2xl font-bold text-[#142d4c]">
                            GHS{" "}
                            {formatMoney(
                              booking.totalAmount,
                            )}
                          </p>
                        </div>
                      </div>

                      {/* QUICK DETAILS */}
                      <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs uppercase tracking-wide text-slate-500">
                            Customer
                          </p>

                          <p className="mt-1 font-semibold text-[#142d4c]">
                            {
                              booking.customerName
                            }
                          </p>

                          <p className="mt-1 text-sm text-slate-500">
                            {
                              booking.phone
                            }
                          </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs uppercase tracking-wide text-slate-500">
                            Dates
                          </p>

                          <p className="mt-1 font-semibold text-[#142d4c]">
                            {formatDate(
                              booking.checkIn,
                            )}
                          </p>

                          <p className="mt-1 text-sm text-slate-500">
                            to{" "}
                            {formatDate(
                              booking.checkOut,
                            )}
                          </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs uppercase tracking-wide text-slate-500">
                            Guests
                          </p>

                          <p className="mt-1 font-semibold text-[#142d4c]">
                            {
                              booking.guests
                            }
                          </p>

                          <p className="mt-1 text-sm capitalize text-slate-500">
                            {
                              booking.bookingType
                            }
                          </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs uppercase tracking-wide text-slate-500">
                            Deposit
                          </p>

                          <p className="mt-1 font-semibold text-[#142d4c]">
                            GHS{" "}
                            {formatMoney(
                              booking.depositAmount,
                            )}
                          </p>

                          <p className="mt-1 text-sm text-slate-500">
                            Balance: GHS{" "}
                            {formatMoney(
                              booking.balanceAmount,
                            )}
                          </p>
                        </div>
                      </div>

                      {/* NOTES */}
                      {booking.customerNotes && (
                        <div className="mt-5 rounded-xl border border-slate-200 p-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            Customer notes
                          </p>

                          <p className="mt-2 text-sm leading-6 text-slate-600">
                            {
                              booking.customerNotes
                            }
                          </p>
                        </div>
                      )}

                      {/* ACTIONS */}
                      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedBooking(
                              booking,
                            )
                          }
                          className="rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-[#142d4c] hover:bg-slate-50"
                        >
                          View Details
                        </button>

                        {booking.bookingStatus ===
                          "pending" && (
                          <>
                            <button
                              type="button"
                              disabled={
                                isProcessing
                              }
                              onClick={() =>
                                handleReject(
                                  booking.id,
                                )
                              }
                              className="rounded-full border border-red-200 px-6 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              Reject
                            </button>

                            <button
                              type="button"
                              disabled={
                                isProcessing
                              }
                              onClick={() =>
                                handleConfirm(
                                  booking.id,
                                )
                              }
                              className="rounded-full bg-[#142d4c] px-6 py-3 text-sm font-semibold text-white hover:bg-[#f95959] disabled:opacity-50"
                            >
                              {isProcessing
                                ? "Processing..."
                                : "Confirm Booking"}
                            </button>
                          </>
                        )}

                        {booking.bookingStatus ===
                          "confirmed" && (
                          <button
                            type="button"
                            disabled={
                              isProcessing
                            }
                            onClick={() =>
                              handleCancel(
                                booking.id,
                              )
                            }
                            className="rounded-full border border-red-200 px-6 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            {isProcessing
                              ? "Processing..."
                              : "Cancel Booking"}
                          </button>
                        )}
                      </div>

                      <p className="mt-5 text-xs text-slate-400">
                        Submitted:{" "}
                        {formatCreatedAt(
                          booking.createdAt,
                        )}
                      </p>
                    </div>
                  </article>
                );
              },
            )}
          </div>
        )}
      </div>

      {/* DETAILS MODAL */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={closeDetails}
        >
          <div
            className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            {/* MODAL HEADER */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-5 border-b border-slate-200 bg-white px-6 py-5 md:px-8">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
                  Booking Details
                </p>

                <h2 className="mt-2 text-2xl font-bold text-[#142d4c]">
                  {
                    selectedBooking.resourceName
                  }
                </h2>

                <p className="mt-1 break-all text-sm text-slate-500">
                  {selectedBooking.id}
                </p>
              </div>

              <button
                type="button"
                onClick={closeDetails}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-lg text-slate-500 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="p-6 md:p-8">
              {/* STATUS */}
              <div className="flex flex-wrap gap-2">
                <span
                  className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${statusClasses(
                    selectedBooking.bookingStatus,
                  )}`}
                >
                  Booking:{" "}
                  {
                    selectedBooking.bookingStatus
                  }
                </span>

                <span
                  className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${paymentStatusClasses(
                    selectedBooking.paymentStatus,
                  )}`}
                >
                  Payment:{" "}
                  {
                    selectedBooking.paymentStatus
                  }
                </span>
              </div>

              {/* CUSTOMER */}
              <section className="mt-8">
                <h3 className="text-lg font-bold text-[#142d4c]">
                  Customer Information
                </h3>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Full name
                    </p>

                    <p className="mt-2 font-semibold text-[#142d4c]">
                      {
                        selectedBooking.customerName
                      }
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Phone
                    </p>

                    <p className="mt-2 font-semibold text-[#142d4c]">
                      {
                        selectedBooking.phone
                      }
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-5 md:col-span-2">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Email
                    </p>

                    <p className="mt-2 break-all font-semibold text-[#142d4c]">
                      {
                        selectedBooking.email
                      }
                    </p>
                  </div>
                </div>
              </section>

              {/* BOOKING */}
              <section className="mt-8">
                <h3 className="text-lg font-bold text-[#142d4c]">
                  Reservation Information
                </h3>

                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Resource
                    </p>

                    <p className="mt-2 font-semibold text-[#142d4c]">
                      {
                        selectedBooking.resourceName
                      }
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Type
                    </p>

                    <p className="mt-2 font-semibold capitalize text-[#142d4c]">
                      {
                        selectedBooking.bookingType
                      }
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Guests
                    </p>

                    <p className="mt-2 font-semibold text-[#142d4c]">
                      {
                        selectedBooking.guests
                      }
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Duration
                    </p>

                    <p className="mt-2 font-semibold text-[#142d4c]">
                      {
                        selectedBooking.durationUnits
                      }{" "}
                      {selectedBooking.bookingType ===
                      "room"
                        ? selectedBooking.durationUnits ===
                          1
                          ? "night"
                          : "nights"
                        : selectedBooking.durationUnits ===
                            1
                          ? "day"
                          : "days"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Check-in / Start
                    </p>

                    <p className="mt-2 font-semibold text-[#142d4c]">
                      {formatDate(
                        selectedBooking.checkIn,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Check-out / End
                    </p>

                    <p className="mt-2 font-semibold text-[#142d4c]">
                      {formatDate(
                        selectedBooking.checkOut,
                      )}
                    </p>
                  </div>
                </div>
              </section>

              {/* FINANCIAL */}
              <section className="mt-8">
                <h3 className="text-lg font-bold text-[#142d4c]">
                  Financial Summary
                </h3>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Total
                    </p>

                    <p className="mt-2 text-xl font-bold text-[#142d4c]">
                      GHS{" "}
                      {formatMoney(
                        selectedBooking.totalAmount,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Deposit
                    </p>

                    <p className="mt-2 text-xl font-bold text-green-600">
                      GHS{" "}
                      {formatMoney(
                        selectedBooking.depositAmount,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Balance
                    </p>

                    <p className="mt-2 text-xl font-bold text-amber-600">
                      GHS{" "}
                      {formatMoney(
                        selectedBooking.balanceAmount,
                      )}
                    </p>
                  </div>
                </div>
              </section>

              {/* PAYMENT REFERENCES */}
              <section className="mt-8">
                <h3 className="text-lg font-bold text-[#142d4c]">
                  Payment Information
                </h3>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Payment method
                    </p>

                    <p className="mt-2 font-semibold capitalize text-[#142d4c]">
                      {selectedBooking.paymentMethod ||
                        "Not paid yet"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Payment reference
                    </p>

                    <p className="mt-2 break-all font-semibold text-[#142d4c]">
                      {selectedBooking.paymentReference ||
                        "Not available"}
                    </p>
                  </div>
                </div>
              </section>

              {/* NOTES */}
              <section className="mt-8">
                <h3 className="text-lg font-bold text-[#142d4c]">
                  Customer Notes
                </h3>

                <div className="mt-4 rounded-xl bg-slate-50 p-5">
                  <p className="leading-7 text-slate-600">
                    {selectedBooking.customerNotes ||
                      "No additional notes were provided."}
                  </p>
                </div>
              </section>

              {/* META */}
              <section className="mt-8">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Submitted
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      {formatCreatedAt(
                        selectedBooking.createdAt,
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      Resource ID
                    </p>

                    <p className="mt-1 break-all text-sm text-slate-600">
                      {
                        selectedBooking.resourceId
                      }
                    </p>
                  </div>
                </div>
              </section>

              {/* MODAL ACTIONS */}
              <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end">
                {selectedBooking.bookingStatus ===
                  "pending" && (
                  <>
                    <button
                      type="button"
                      disabled={
                        processingId ===
                        selectedBooking.id
                      }
                      onClick={() =>
                        handleReject(
                          selectedBooking.id,
                        )
                      }
                      className="rounded-full border border-red-200 px-6 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Reject Booking
                    </button>

                    <button
                      type="button"
                      disabled={
                        processingId ===
                        selectedBooking.id
                      }
                      onClick={() =>
                        handleConfirm(
                          selectedBooking.id,
                        )
                      }
                      className="rounded-full bg-[#142d4c] px-6 py-3 text-sm font-semibold text-white hover:bg-[#f95959] disabled:opacity-50"
                    >
                      Confirm Booking
                    </button>
                  </>
                )}

                {selectedBooking.bookingStatus ===
                  "confirmed" && (
                  <button
                    type="button"
                    disabled={
                      processingId ===
                      selectedBooking.id
                    }
                    onClick={() =>
                      handleCancel(
                        selectedBooking.id,
                      )
                    }
                    className="rounded-full border border-red-200 px-6 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Cancel Booking
                  </button>
                )}

                <button
                  type="button"
                  onClick={closeDetails}
                  className="rounded-full bg-slate-100 px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminBookings;
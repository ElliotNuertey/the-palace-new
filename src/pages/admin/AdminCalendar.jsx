import { useEffect, useMemo, useState } from "react";

import {
  collection,
  onSnapshot,
  query,
  orderBy,
} from "firebase/firestore";

import { db } from "../../firebase/firebase";

function formatMoney(value) {
  return Number(value || 0).toLocaleString("en-GH");
}

function parseDate(dateString) {
  if (!dateString) {
    return null;
  }

  const date = new Date(
    `${dateString}T00:00:00`,
  );

  return Number.isNaN(date.getTime())
    ? null
    : date;
}

function formatLongDate(dateString) {
  const date = parseDate(dateString);

  if (!date) {
    return "—";
  }

  return date.toLocaleDateString("en-GH", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatMonthTitle(date) {
  return date.toLocaleDateString("en-GH", {
    month: "long",
    year: "numeric",
  });
}

function getMonthStart(date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    1,
  );
}

function getMonthEnd(date) {
  return new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0,
  );
}

function isSameDay(dateA, dateB) {
  if (!dateA || !dateB) {
    return false;
  }

  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}

function getBookingStartDate(booking) {
  return parseDate(booking.checkIn);
}

function getBookingEndDate(booking) {
  return (
    parseDate(booking.endDateExclusive) ||
    parseDate(booking.checkOut)
  );
}

function bookingCoversDate(booking, date) {
  const start = getBookingStartDate(booking);
  const end = getBookingEndDate(booking);

  if (!start || !end) {
    return false;
  }

  return date >= start && date < end;
}

function statusBadge(status) {
  switch (status) {
    case "confirmed":
      return "bg-green-100 text-green-700";

    case "pending":
      return "bg-amber-100 text-amber-700";

    case "cancelled":
      return "bg-slate-100 text-slate-600";

    case "rejected":
      return "bg-red-100 text-red-700";

    default:
      return "bg-slate-100 text-slate-600";
  }
}

function paymentBadge(status) {
  switch (status) {
    case "fully-paid":
      return "bg-green-100 text-green-700";

    case "deposit-paid":
      return "bg-blue-100 text-blue-700";

    case "payment-failed":
      return "bg-red-100 text-red-700";

    default:
      return "bg-amber-100 text-amber-700";
  }
}

function AdminCalendar() {
  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [currentMonth, setCurrentMonth] = useState(
    new Date(
      new Date().getFullYear(),
      new Date().getMonth(),
      1,
    ),
  );

  const [selectedBooking, setSelectedBooking] =
    useState(null);

  const [resourceFilter, setResourceFilter] =
    useState("all");

  const [statusFilter, setStatusFilter] =
    useState("confirmed");

  useEffect(() => {
    const bookingsQuery = query(
      collection(db, "bookings"),
      orderBy("createdAt", "desc"),
    );

    const unsubscribe = onSnapshot(
      bookingsQuery,
      (snapshot) => {
        const data = snapshot.docs.map(
          (document) => ({
            id: document.id,
            ...document.data(),
          }),
        );

        setBookings(data);
        setLoading(false);
      },
      (listenerError) => {
        console.error(
          "Calendar listener error:",
          listenerError,
        );

        setError(
          listenerError.message ||
            "Unable to load bookings.",
        );

        setLoading(false);
      },
    );

    return () => {
      unsubscribe();
    };
  }, []);

  const resources = useMemo(() => {
    const names = bookings
      .map(
        (booking) =>
          booking.resourceName,
      )
      .filter(Boolean);

    return [
      "all",
      ...Array.from(
        new Set(names),
      ).sort(),
    ];
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter(
      (booking) => {
        const matchesResource =
          resourceFilter === "all" ||
          booking.resourceName ===
            resourceFilter;

        const matchesStatus =
          statusFilter === "all" ||
          booking.bookingStatus ===
            statusFilter;

        return (
          matchesResource &&
          matchesStatus
        );
      },
    );
  }, [
    bookings,
    resourceFilter,
    statusFilter,
  ]);

  const calendarDays = useMemo(() => {
    const monthStart =
      getMonthStart(currentMonth);

    const monthEnd =
      getMonthEnd(currentMonth);

    const firstDay =
      monthStart.getDay();

    const daysInMonth =
      monthEnd.getDate();

    const days = [];

    for (
      let index = 0;
      index < firstDay;
      index += 1
    ) {
      days.push(null);
    }

    for (
      let day = 1;
      day <= daysInMonth;
      day += 1
    ) {
      days.push(
        new Date(
          currentMonth.getFullYear(),
          currentMonth.getMonth(),
          day,
        ),
      );
    }

    return days;
  }, [currentMonth]);

  const today = new Date();

  const confirmedCount =
    bookings.filter(
      (booking) =>
        booking.bookingStatus ===
        "confirmed",
    ).length;

  const pendingCount =
    bookings.filter(
      (booking) =>
        booking.bookingStatus ===
        "pending",
    ).length;

  const cancelledCount =
    bookings.filter(
      (booking) =>
        booking.bookingStatus ===
        "cancelled",
    ).length;

  function previousMonth() {
    setCurrentMonth(
      (previous) =>
        new Date(
          previous.getFullYear(),
          previous.getMonth() - 1,
          1,
        ),
    );
  }

  function nextMonth() {
    setCurrentMonth(
      (previous) =>
        new Date(
          previous.getFullYear(),
          previous.getMonth() + 1,
          1,
        ),
    );
  }

  function goToToday() {
    setCurrentMonth(
      new Date(
        today.getFullYear(),
        today.getMonth(),
        1,
      ),
    );
  }

  function getBookingsForDay(date) {
    if (!date) {
      return [];
    }

    return filteredBookings.filter(
      (booking) =>
        bookingCoversDate(
          booking,
          date,
        ),
    );
  }

  return (
    <div>
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-3">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
              Operations
            </p>

            {!loading && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
                Live
              </span>
            )}
          </div>

          <h1 className="mt-2 text-3xl font-bold text-[#142d4c]">
            Booking Calendar
          </h1>

          <p className="mt-2 max-w-2xl text-slate-600">
            View reservations and booking activity at a glance.
          </p>
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* SUMMARY */}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Confirmed
          </p>

          <p className="mt-2 text-3xl font-bold text-green-600">
            {confirmedCount}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Pending
          </p>

          <p className="mt-2 text-3xl font-bold text-amber-600">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Cancelled
          </p>

          <p className="mt-2 text-3xl font-bold text-slate-600">
            {cancelledCount}
          </p>
        </div>
      </div>

      {/* FILTERS */}

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <label className="block text-sm font-semibold text-slate-700">
            Resource
          </label>

          <select
            value={resourceFilter}
            onChange={(event) =>
              setResourceFilter(
                event.target.value,
              )
            }
            className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#142d4c]"
          >
            {resources.map(
              (resource) => (
                <option
                  key={resource}
                  value={resource}
                >
                  {resource ===
                  "all"
                    ? "All rooms & facilities"
                    : resource}
                </option>
              ),
            )}
          </select>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <label className="block text-sm font-semibold text-slate-700">
            Booking status
          </label>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value,
              )
            }
            className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#142d4c]"
          >
            <option value="confirmed">
              Confirmed
            </option>

            <option value="pending">
              Pending
            </option>

            <option value="cancelled">
              Cancelled
            </option>

            <option value="all">
              All statuses
            </option>
          </select>
        </div>
      </div>

      {/* CALENDAR */}

      <div className="mt-8 overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={previousMonth}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-[#142d4c] hover:bg-slate-50"
            >
              ←
            </button>

            <h2 className="min-w-[190px] text-center text-xl font-bold text-[#142d4c]">
              {formatMonthTitle(
                currentMonth,
              )}
            </h2>

            <button
              type="button"
              onClick={nextMonth}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-[#142d4c] hover:bg-slate-50"
            >
              →
            </button>
          </div>

          <button
            type="button"
            onClick={goToToday}
            className="rounded-full border border-[#142d4c] px-5 py-2.5 text-sm font-semibold text-[#142d4c] hover:bg-[#142d4c] hover:text-white"
          >
            Today
          </button>
        </div>

        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {[
            "Sun",
            "Mon",
            "Tue",
            "Wed",
            "Thu",
            "Fri",
            "Sat",
          ].map(
            (day) => (
              <div
                key={day}
                className="p-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                {day}
              </div>
            ),
          )}
        </div>

        <div className="grid grid-cols-7">
          {calendarDays.map(
            (date, index) => {
              if (!date) {
                return (
                  <div
                    key={`empty-${index}`}
                    className="min-h-[120px] border-b border-r border-slate-100 bg-slate-50/50"
                  />
                );
              }

              const dayBookings =
                getBookingsForDay(
                  date,
                );

              const isToday =
                isSameDay(
                  date,
                  today,
                );

              return (
                <div
                  key={`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`}
                  className="min-h-[120px] border-b border-r border-slate-100 p-2"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold ${
                        isToday
                          ? "bg-[#f95959] text-white"
                          : "text-slate-600"
                      }`}
                    >
                      {date.getDate()}
                    </span>

                    {dayBookings.length >
                      0 && (
                      <span className="text-[10px] font-semibold text-slate-400">
                        {
                          dayBookings.length
                        }
                      </span>
                    )}
                  </div>

                  <div className="mt-2 space-y-1">
                    {dayBookings
                      .slice(0, 3)
                      .map(
                        (booking) => (
                          <button
                            key={
                              booking.id
                            }
                            type="button"
                            onClick={() =>
                              setSelectedBooking(
                                booking,
                              )
                            }
                            className={`w-full rounded-lg px-2 py-1.5 text-left text-[11px] font-semibold transition hover:opacity-80 ${
                              booking.bookingStatus ===
                              "confirmed"
                                ? "bg-green-100 text-green-700"
                                : booking.bookingStatus ===
                                    "pending"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            <span className="block truncate">
                              {
                                booking.resourceName
                              }
                            </span>

                            <span className="block truncate font-normal">
                              {
                                booking.customerName
                              }
                            </span>
                          </button>
                        ),
                      )}

                    {dayBookings.length >
                      3 && (
                      <p className="px-2 text-[10px] font-semibold text-slate-400">
                        +
                        {dayBookings.length -
                          3}{" "}
                        more
                      </p>
                    )}
                  </div>
                </div>
              );
            },
          )}
        </div>
      </div>

      {/* LEGEND */}

      <div className="mt-5 flex flex-wrap gap-5 text-sm text-slate-600">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-green-500" />
          Confirmed
        </div>

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-amber-500" />
          Pending
        </div>

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-slate-400" />
          Cancelled
        </div>
      </div>

      {/* BOOKING DETAILS */}

      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() =>
            setSelectedBooking(
              null,
            )
          }
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <div className="flex items-start justify-between gap-5 border-b border-slate-200 p-6">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
                  Booking
                </p>

                <h2 className="mt-2 text-2xl font-bold text-[#142d4c]">
                  {
                    selectedBooking.resourceName
                  }
                </h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedBooking(
                    null,
                  )
                }
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              <div className="flex flex-wrap gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusBadge(
                    selectedBooking.bookingStatus,
                  )}`}
                >
                  {
                    selectedBooking.bookingStatus
                  }
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${paymentBadge(
                    selectedBooking.paymentStatus,
                  )}`}
                >
                  {
                    selectedBooking.paymentStatus
                  }
                </span>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Customer
                  </p>

                  <p className="mt-1 font-semibold text-[#142d4c]">
                    {
                      selectedBooking.customerName
                    }
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Guests
                  </p>

                  <p className="mt-1 font-semibold text-[#142d4c]">
                    {
                      selectedBooking.guests
                    }
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Check-in
                  </p>

                  <p className="mt-1 font-semibold text-[#142d4c]">
                    {formatLongDate(
                      selectedBooking.checkIn,
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Check-out
                  </p>

                  <p className="mt-1 font-semibold text-[#142d4c]">
                    {formatLongDate(
                      selectedBooking.checkOut,
                    )}
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Customer email
                </p>

                <p className="mt-1 break-all font-semibold text-[#142d4c]">
                  {
                    selectedBooking.email
                  }
                </p>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Total
                  </p>

                  <p className="mt-1 font-bold text-[#142d4c]">
                    GHS{" "}
                    {formatMoney(
                      selectedBooking.totalAmount,
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Deposit
                  </p>

                  <p className="mt-1 font-bold text-green-600">
                    GHS{" "}
                    {formatMoney(
                      selectedBooking.depositAmount,
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Balance
                  </p>

                  <p className="mt-1 font-bold text-amber-600">
                    GHS{" "}
                    {formatMoney(
                      selectedBooking.balanceAmount,
                    )}
                  </p>
                </div>
              </div>

              {selectedBooking.customerNotes && (
                <div className="mt-5 rounded-xl border border-slate-200 p-4">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Customer notes
                  </p>

                  <p className="mt-2 leading-6 text-slate-600">
                    {
                      selectedBooking.customerNotes
                    }
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  setSelectedBooking(
                    null,
                  )
                }
                className="mt-6 w-full rounded-full bg-[#142d4c] px-6 py-3 font-semibold text-white hover:bg-[#f95959]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminCalendar;
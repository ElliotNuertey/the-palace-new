import { useEffect, useMemo, useState } from "react";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
} from "firebase/firestore";

import { db } from "../../firebase/firebase";

function formatMoney(value) {
  return Number(value || 0).toLocaleString(
    "en-GH",
  );
}

function formatBookingDate(timestamp) {
  if (!timestamp) {
    return "Recently";
  }

  try {
    return timestamp
      .toDate()
      .toLocaleDateString("en-GH", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
  } catch {
    return "Recently";
  }
}

function statusClasses(status) {
  switch (status) {
    case "confirmed":
      return "bg-green-100 text-green-700";

    case "pending":
      return "bg-amber-100 text-amber-700";

    case "cancelled":
      return "bg-slate-100 text-slate-600";

    case "rejected":
      return "bg-red-100 text-red-700";

    case "fully-paid":
      return "bg-green-100 text-green-700";

    case "deposit-paid":
      return "bg-blue-100 text-blue-700";

    default:
      return "bg-slate-100 text-slate-600";
  }
}

function AdminDashboard() {
  const [rooms, setRooms] = useState([]);

  const [facilities, setFacilities] =
    useState([]);

  const [bookings, setBookings] =
    useState([]);

  const [payments, setPayments] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    let activeListeners = 0;

    const handleLoaded = () => {
      activeListeners += 1;

      if (activeListeners >= 4) {
        setLoading(false);
      }
    };

    const handleError = (listenerError) => {
      console.error(
        "Dashboard listener error:",
        listenerError,
      );

      setError(
        listenerError.message ||
          "Unable to load live dashboard data.",
      );

      setLoading(false);
    };

    const unsubscribeRooms =
      onSnapshot(
        collection(db, "rooms"),
        (snapshot) => {
          const data =
            snapshot.docs.map(
              (document) => ({
                id: document.id,
                ...document.data(),
              }),
            );

          setRooms(data);
          handleLoaded();
        },
        handleError,
      );

    const unsubscribeFacilities =
      onSnapshot(
        collection(
          db,
          "facilities",
        ),
        (snapshot) => {
          const data =
            snapshot.docs.map(
              (document) => ({
                id: document.id,
                ...document.data(),
              }),
            );

          setFacilities(data);
          handleLoaded();
        },
        handleError,
      );

    const bookingsQuery =
      query(
        collection(
          db,
          "bookings",
        ),
        orderBy(
          "createdAt",
          "desc",
        ),
      );

    const unsubscribeBookings =
      onSnapshot(
        bookingsQuery,
        (snapshot) => {
          const data =
            snapshot.docs.map(
              (document) => ({
                id: document.id,
                ...document.data(),
              }),
            );

          setBookings(data);
          handleLoaded();
        },
        handleError,
      );

    const paymentsQuery =
      query(
        collection(
          db,
          "payments",
        ),
        orderBy(
          "createdAt",
          "desc",
        ),
      );

    const unsubscribePayments =
      onSnapshot(
        paymentsQuery,
        (snapshot) => {
          const data =
            snapshot.docs.map(
              (document) => ({
                id: document.id,
                ...document.data(),
              }),
            );

          setPayments(data);
          handleLoaded();
        },
        handleError,
      );

    return () => {
      unsubscribeRooms();
      unsubscribeFacilities();
      unsubscribeBookings();
      unsubscribePayments();
    };
  }, []);

  const totalBookings =
    bookings.length;

  const pendingBookings =
    bookings.filter(
      (booking) =>
        booking.bookingStatus ===
        "pending",
    ).length;

  const confirmedBookings =
    bookings.filter(
      (booking) =>
        booking.bookingStatus ===
        "confirmed",
    ).length;

  const cancelledBookings =
    bookings.filter(
      (booking) =>
        booking.bookingStatus ===
        "cancelled",
    ).length;

  const rejectedBookings =
    bookings.filter(
      (booking) =>
        booking.bookingStatus ===
        "rejected",
    ).length;

  const confirmedRevenue =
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
            booking.totalAmount || 0,
          ),
        0,
      );

  const depositRevenue =
    payments
      .filter(
        (payment) =>
          payment.paymentType ===
            "deposit" &&
          payment.status === "paid",
      )
      .reduce(
        (total, payment) =>
          total +
          Number(
            payment.amount || 0,
          ),
        0,
      );

  const balanceRevenue =
    payments
      .filter(
        (payment) =>
          payment.paymentType ===
            "balance" &&
          payment.status === "paid",
      )
      .reduce(
        (total, payment) =>
          total +
          Number(
            payment.amount || 0,
          ),
        0,
      );

  const totalCollected =
    depositRevenue +
    balanceRevenue;

  const outstandingPayments =
    payments
      .filter(
        (payment) =>
          payment.status ===
          "unpaid",
      )
      .reduce(
        (total, payment) =>
          total +
          Number(
            payment.amount || 0,
          ),
        0,
      );

  const availableRooms =
    rooms.filter(
      (room) =>
        room.status !==
          "maintenance" &&
        room.status !==
          "inactive",
    ).length;

  const availableFacilities =
    facilities.filter(
      (facility) =>
        facility.status !==
          "maintenance" &&
        facility.status !==
          "inactive",
    ).length;

  const recentBookings =
    useMemo(() => {
      return bookings.slice(0, 6);
    }, [bookings]);

  return (
    <div>
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-3">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
              Overview
            </p>

            {!loading && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
                Live
              </span>
            )}
          </div>

          <h1 className="mt-2 text-3xl font-bold text-[#142d4c]">
            Dashboard
          </h1>

          <p className="mt-2 max-w-2xl text-slate-600">
            Monitor rooms, facilities, bookings and payments in real time.
          </p>
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">
          {error}
        </div>
      )}

      {/* MAIN STATS */}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Total bookings
          </p>

          <p className="mt-2 text-3xl font-bold text-[#142d4c]">
            {loading
              ? "..."
              : totalBookings}
          </p>

          <p className="mt-2 text-xs text-slate-400">
            All customer booking requests
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Pending bookings
          </p>

          <p className="mt-2 text-3xl font-bold text-amber-600">
            {loading
              ? "..."
              : pendingBookings}
          </p>

          <p className="mt-2 text-xs text-slate-400">
            Awaiting confirmation
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Confirmed bookings
          </p>

          <p className="mt-2 text-3xl font-bold text-green-600">
            {loading
              ? "..."
              : confirmedBookings}
          </p>

          <p className="mt-2 text-xs text-slate-400">
            Active confirmed reservations
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Booking value
          </p>

          <p className="mt-2 text-2xl font-bold text-[#142d4c]">
            GHS{" "}
            {loading
              ? "..."
              : formatMoney(
                  confirmedRevenue,
                )}
          </p>

          <p className="mt-2 text-xs text-slate-400">
            Confirmed bookings
          </p>
        </div>
      </div>

      {/* INVENTORY + MONEY */}

      <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Rooms
          </p>

          <div className="mt-2 flex items-end justify-between gap-4">
            <p className="text-3xl font-bold text-[#142d4c]">
              {rooms.length}
            </p>

            <p className="text-sm font-semibold text-green-600">
              {availableRooms} available
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Facilities
          </p>

          <div className="mt-2 flex items-end justify-between gap-4">
            <p className="text-3xl font-bold text-[#142d4c]">
              {facilities.length}
            </p>

            <p className="text-sm font-semibold text-green-600">
              {availableFacilities} available
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Collected payments
          </p>

          <p className="mt-2 text-2xl font-bold text-green-600">
            GHS{" "}
            {formatMoney(
              totalCollected,
            )}
          </p>

          <p className="mt-2 text-xs text-slate-400">
            Deposits + balances received
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Outstanding payments
          </p>

          <p className="mt-2 text-2xl font-bold text-amber-600">
            GHS{" "}
            {formatMoney(
              outstandingPayments,
            )}
          </p>

          <p className="mt-2 text-xs text-slate-400">
            Currently unpaid
          </p>
        </div>
      </div>

      {/* STATUS SUMMARY + RECENT BOOKINGS */}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <div className="rounded-2xl bg-white p-6 shadow-sm md:p-7">
          <h2 className="text-xl font-bold text-[#142d4c]">
            Booking Status
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Current reservation breakdown
          </p>

          <div className="mt-7 space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-amber-50 p-4">
              <span className="font-medium text-amber-900">
                Pending
              </span>

              <span className="text-xl font-bold text-amber-600">
                {pendingBookings}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-green-50 p-4">
              <span className="font-medium text-green-900">
                Confirmed
              </span>

              <span className="text-xl font-bold text-green-600">
                {confirmedBookings}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
              <span className="font-medium text-slate-700">
                Cancelled
              </span>

              <span className="text-xl font-bold text-slate-600">
                {cancelledBookings}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-red-50 p-4">
              <span className="font-medium text-red-900">
                Rejected
              </span>

              <span className="text-xl font-bold text-red-600">
                {rejectedBookings}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm md:p-7">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-[#142d4c]">
                Recent Bookings
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Latest customer reservations
              </p>
            </div>

            <a
              href="/admin/bookings"
              className="text-sm font-semibold text-[#f95959] hover:text-[#142d4c]"
            >
              View all
            </a>
          </div>

          {recentBookings.length ===
          0 ? (
            <div className="py-12 text-center text-slate-500">
              No bookings yet.
            </div>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-3 py-3">
                      Customer
                    </th>

                    <th className="px-3 py-3">
                      Booking
                    </th>

                    <th className="px-3 py-3">
                      Status
                    </th>

                    <th className="px-3 py-3">
                      Value
                    </th>

                    <th className="px-3 py-3">
                      Date
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {recentBookings.map(
                    (booking) => (
                      <tr
                        key={booking.id}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-3 py-4">
                          <p className="font-semibold text-[#142d4c]">
                            {
                              booking.customerName
                            }
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {
                              booking.email
                            }
                          </p>
                        </td>

                        <td className="px-3 py-4">
                          <p className="font-medium text-[#142d4c]">
                            {
                              booking.resourceName
                            }
                          </p>

                          <p className="mt-1 text-xs capitalize text-slate-500">
                            {
                              booking.bookingType
                            }
                          </p>
                        </td>

                        <td className="px-3 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClasses(
                              booking.bookingStatus,
                            )}`}
                          >
                            {
                              booking.bookingStatus
                            }
                          </span>
                        </td>

                        <td className="px-3 py-4 text-sm font-semibold text-[#142d4c]">
                          GHS{" "}
                          {formatMoney(
                            booking.totalAmount,
                          )}
                        </td>

                        <td className="px-3 py-4 text-sm text-slate-500">
                          {formatBookingDate(
                            booking.createdAt,
                          )}
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* FINANCIAL OVERVIEW */}

      <div className="mt-8 rounded-2xl bg-[#142d4c] p-7 text-white shadow-sm">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
              Financial Overview
            </p>

            <h2 className="mt-2 text-2xl font-bold">
              Payment Collection
            </h2>
          </div>

          <a
            href="/admin/payments"
            className="rounded-full border border-white/30 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
          >
            View Payments
          </a>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl bg-white/10 p-5">
            <p className="text-sm text-slate-300">
              Deposit revenue
            </p>

            <p className="mt-2 text-2xl font-bold">
              GHS{" "}
              {formatMoney(
                depositRevenue,
              )}
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 p-5">
            <p className="text-sm text-slate-300">
              Balance revenue
            </p>

            <p className="mt-2 text-2xl font-bold">
              GHS{" "}
              {formatMoney(
                balanceRevenue,
              )}
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 p-5">
            <p className="text-sm text-slate-300">
              Total collected
            </p>

            <p className="mt-2 text-2xl font-bold">
              GHS{" "}
              {formatMoney(
                totalCollected,
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
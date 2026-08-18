import { useEffect, useState } from "react";

import {
  Link,
  useSearchParams,
} from "react-router";

import {
  getBookingPaymentStatus,
} from "../services/customerBookingService";

function formatMoney(value) {
  return Number(
    value || 0,
  ).toLocaleString(
    "en-GH",
  );
}

function BookingConfirmation() {
  const [searchParams] =
    useSearchParams();

  const bookingId =
    searchParams.get(
      "bookingId",
    );

  const [booking, setBooking] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [checking, setChecking] =
    useState(false);

  async function loadBookingStatus(
    showMainLoader = false,
  ) {
    try {
      if (showMainLoader) {
        setLoading(true);
      }

      setChecking(true);
      setError("");

      const savedBooking =
        JSON.parse(
          localStorage.getItem(
            "palaceLastBooking",
          ) || "null",
        );

      const actualBookingId =
        bookingId ||
        savedBooking?.id;

      const email =
        savedBooking?.email;

      if (
        !actualBookingId ||
        !email
      ) {
        throw new Error(
          "We need your booking information and email to retrieve the booking.",
        );
      }

      const result =
        await getBookingPaymentStatus(
          actualBookingId,
          email,
        );

      if (!result?.booking) {
        throw new Error(
          "We couldn't retrieve your booking status.",
        );
      }

      setBooking(
        result.booking,
      );

      const updatedLocalBooking = {
        ...(savedBooking || {}),
        ...result.booking,
        id:
          result.booking.id ||
          actualBookingId,
        email:
          result.booking.email ||
          email,
      };

      localStorage.setItem(
        "palaceLastBooking",
        JSON.stringify(
          updatedLocalBooking,
        ),
      );
    } catch (err) {
      console.error(
        "Booking status error:",
        err,
      );

      if (!booking) {
        setError(
          err.message ||
            "Unable to retrieve your booking.",
        );
      }
    } finally {
      setLoading(false);
      setChecking(false);
    }
  }

  useEffect(() => {
    loadBookingStatus(true);
  }, [bookingId]);

  useEffect(() => {
    if (!booking) {
      return undefined;
    }

    const bookingFinished = [
      "confirmed",
      "cancelled",
      "rejected",
    ].includes(
      booking.bookingStatus,
    );

    if (bookingFinished) {
      return undefined;
    }

    const intervalId =
      setInterval(() => {
        loadBookingStatus(false);
      }, 3000);

    return () => {
      clearInterval(
        intervalId,
      );
    };
  }, [
    booking?.bookingStatus,
    booking?.paymentStatus,
    bookingId,
  ]);

  if (loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-[#142d4c]" />

          <p className="mt-4 text-slate-600">
            Checking your booking status...
          </p>
        </div>
      </main>
    );
  }

  if (error || !booking) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5">
        <div className="max-w-lg text-center">
          <h1 className="text-4xl font-bold text-[#142d4c]">
            Unable to retrieve booking
          </h1>

          <p className="mt-4 leading-7 text-slate-600">
            {error ||
              "We couldn't retrieve your booking."}
          </p>

          <Link
            to="/booking"
            className="mt-6 inline-flex rounded-full bg-[#142d4c] px-6 py-3 font-semibold text-white"
          >
            Make a New Booking
          </Link>
        </div>
      </main>
    );
  }

  const isConfirmed =
    booking.bookingStatus ===
    "confirmed";

  const isCancelled =
    booking.bookingStatus ===
    "cancelled";

  const isRejected =
    booking.bookingStatus ===
    "rejected";

  const depositPaid =
    booking.paymentStatus ===
    "deposit-paid";

  const fullyPaid =
    booking.paymentStatus ===
    "fully-paid";

  const canRequestRefund =
    isConfirmed &&
    (depositPaid ||
      fullyPaid);

  return (
    <main className="bg-slate-50 px-5 py-16 md:py-24">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-3xl bg-white p-8 text-center shadow-sm md:p-12">
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full text-3xl ${
              fullyPaid ||
              depositPaid ||
              isConfirmed
                ? "bg-green-100 text-green-700"
                : isCancelled ||
                    isRejected
                  ? "bg-red-100 text-red-700"
                  : "bg-amber-100 text-amber-700"
            }`}
          >
            {fullyPaid ||
            depositPaid ||
            isConfirmed
              ? "✓"
              : isCancelled ||
                  isRejected
                ? "×"
                : "!"}
          </div>

          <p className="mt-6 text-sm font-semibold uppercase tracking-[0.25em] text-[#f95959]">
            Booking Status
          </p>

          <h1 className="mt-3 text-4xl font-bold text-[#142d4c]">
            {fullyPaid
              ? "Booking Fully Paid"
              : depositPaid
                ? "Deposit Paid"
                : isConfirmed
                  ? "Booking Confirmed"
                  : isCancelled
                    ? "Booking Cancelled"
                    : isRejected
                      ? "Booking Rejected"
                      : "Booking Request Received"}
          </h1>

          <p className="mx-auto mt-5 max-w-2xl leading-7 text-slate-600">
            {fullyPaid
              ? "Your booking is fully paid and confirmed."
              : depositPaid
                ? "Your deposit has been recorded successfully."
                : isConfirmed
                  ? "Your booking is confirmed and a 50% deposit is required."
                  : isCancelled
                    ? "Your booking has been cancelled."
                    : isRejected
                      ? "Unfortunately, The Palace New could not confirm this booking request."
                      : "Your booking request has been received and is awaiting confirmation by The Palace New."}
          </p>

          <div className="mt-8 rounded-2xl bg-slate-50 p-6 text-left">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Booking ID
                </p>

                <p className="mt-1 break-all font-semibold text-[#142d4c]">
                  {booking.id}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Booking status
                </p>

                <p
                  className={`mt-1 font-semibold capitalize ${
                    isConfirmed ||
                    depositPaid ||
                    fullyPaid
                      ? "text-green-600"
                      : isCancelled ||
                          isRejected
                        ? "text-red-600"
                        : "text-amber-600"
                  }`}
                >
                  {
                    booking.bookingStatus
                  }
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Payment status
                </p>

                <p
                  className={`mt-1 font-semibold capitalize ${
                    depositPaid ||
                    fullyPaid
                      ? "text-green-600"
                      : "text-amber-600"
                  }`}
                >
                  {
                    booking.paymentStatus ||
                    "unpaid"
                  }
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Booking
                </p>

                <p className="mt-1 font-semibold text-[#142d4c]">
                  {
                    booking.resourceName
                  }
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Start
                </p>

                <p className="mt-1 font-semibold text-[#142d4c]">
                  {booking.checkIn}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  End
                </p>

                <p className="mt-1 font-semibold text-[#142d4c]">
                  {booking.checkOut}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Total
                </p>

                <p className="mt-1 font-semibold text-[#142d4c]">
                  GHS{" "}
                  {formatMoney(
                    booking.totalAmount,
                  )}
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Deposit
                </p>

                <p className="mt-1 font-semibold text-[#142d4c]">
                  GHS{" "}
                  {formatMoney(
                    booking.depositAmount,
                  )}
                </p>
              </div>
            </div>
          </div>

          {canRequestRefund && (
            <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5">
              <p className="font-semibold text-red-900">
                Need to cancel and request
                a refund?
              </p>

              <p className="mt-2 text-sm leading-6 text-red-800">
                You can submit a refund request
                for the amount you have already
                paid. The Palace New will review
                the request before processing any
                refund.
              </p>

              <Link
                to={`/refund-request?bookingId=${booking.id}`}
                className="mt-5 inline-flex rounded-full border border-red-300 bg-white px-7 py-3 font-semibold text-red-700 hover:bg-red-100"
              >
                Request a Refund
              </Link>
            </div>
          )}

          {!isConfirmed &&
            !depositPaid &&
            !fullyPaid &&
            !isCancelled &&
            !isRejected && (
              <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-left">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-amber-600 border-t-transparent" />
                  </div>

                  <div>
                    <p className="font-semibold text-amber-900">
                      Awaiting confirmation
                    </p>

                    <p className="mt-1 text-sm text-amber-800">
                      We're checking for your
                      confirmation automatically.
                      You do not need to refresh
                      this page.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    loadBookingStatus(
                      false,
                    )
                  }
                  disabled={checking}
                  className="mt-4 rounded-full border border-amber-300 px-5 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                >
                  {checking
                    ? "Checking..."
                    : "Check Status Now"}
                </button>
              </div>
            )}

          {isConfirmed &&
            !depositPaid &&
            !fullyPaid && (
              <div className="mt-8 rounded-2xl border border-green-200 bg-green-50 p-5">
                <p className="font-semibold text-green-900">
                  Your booking is confirmed.
                </p>

                <p className="mt-2 text-sm leading-6 text-green-800">
                  Your 50% deposit is now due.
                </p>

                <Link
                  to={`/payment?bookingId=${booking.id}`}
                  className="mt-5 inline-flex rounded-full bg-[#142d4c] px-7 py-3 font-semibold text-white hover:bg-[#f95959]"
                >
                  Proceed to Payment
                </Link>
              </div>
            )}

          {depositPaid &&
            !fullyPaid && (
              <div className="mt-8 rounded-2xl border border-green-200 bg-green-50 p-5 text-left">
                <p className="font-semibold text-green-900">
                  Deposit successfully
                  recorded.
                </p>

                <p className="mt-2 text-sm leading-6 text-green-800">
                  Your remaining balance is
                  {" "}
                  <strong>
                    GHS{" "}
                    {formatMoney(
                      booking.balanceAmount,
                    )}
                  </strong>
                  .
                </p>
              </div>
            )}

          {fullyPaid && (
            <div className="mt-8 rounded-2xl border border-green-200 bg-green-50 p-5 text-left">
              <p className="font-semibold text-green-900">
                Your booking is fully paid.
              </p>

              <p className="mt-2 text-sm leading-6 text-green-800">
                No further payment is currently
                required.
              </p>
            </div>
          )}

          {isCancelled && (
            <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-left">
              <p className="font-semibold text-red-900">
                This booking has been
                cancelled.
              </p>
            </div>
          )}

          {isRejected && (
            <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-left">
              <p className="font-semibold text-red-900">
                Booking request not confirmed.
              </p>
            </div>
          )}

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/"
              className="rounded-full border border-[#142d4c] px-7 py-3 font-semibold text-[#142d4c] hover:bg-[#142d4c] hover:text-white"
            >
              Back Home
            </Link>

            <Link
              to="/booking"
              className="rounded-full bg-[#142d4c] px-7 py-3 font-semibold text-white hover:bg-[#f95959]"
            >
              New Booking
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

export default BookingConfirmation;
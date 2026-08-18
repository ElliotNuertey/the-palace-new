import { useEffect, useState } from "react";
import {
  Link,
  useSearchParams,
} from "react-router";

import {
  getBookingPaymentStatus,
} from "../services/customerBookingService";

const FUNCTIONS_BASE_URL =
  import.meta.env.VITE_FIREBASE_FUNCTIONS_URL ||
  "http://127.0.0.1:5001/the-palace-new/us-central1";

function formatMoney(value) {
  return Number(value || 0).toLocaleString(
    "en-GH",
  );
}

function Payment() {
  const [searchParams] =
    useSearchParams();

  const requestedPaymentType =
    searchParams.get(
      "type",
    );

  const [booking, setBooking] =
    useState(null);

  const [payments, setPayments] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [
    paymentLoading,
    setPaymentLoading,
  ] = useState(false);

  const [error, setError] =
    useState("");

  const bookingId =
    searchParams.get(
      "bookingId",
    );

  async function loadBooking() {
    try {
      setLoading(true);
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
          "Booking information is missing.",
        );
      }

      const result =
        await getBookingPaymentStatus(
          actualBookingId,
          email,
        );

      setBooking(
        result.booking,
      );

      setPayments(
        result.payments,
      );

      localStorage.setItem(
        "palaceLastBooking",
        JSON.stringify(
          {
            ...(savedBooking || {}),
            ...result.booking,
          },
        ),
      );
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Unable to retrieve your booking.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBooking();
  }, [bookingId]);

  async function handlePayment(
    paymentType,
  ) {
    if (!booking) {
      return;
    }

    try {
      setPaymentLoading(true);
      setError("");

      const response =
        await fetch(
          `${FUNCTIONS_BASE_URL}/initializeBookingPayment`,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              bookingId:
                booking.id,

              email:
                booking.email,

              paymentType,
            }),
          },
        );

      const result =
        await response.json();

      if (
        !response.ok ||
        !result.success
      ) {
        throw new Error(
          result.message ||
            "Unable to initialize payment.",
        );
      }

      window.location.href =
        result.authorizationUrl;
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Unable to start payment.",
      );

      setPaymentLoading(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5">
        <p className="text-slate-600">
          Checking your booking...
        </p>
      </main>
    );
  }

  if (error || !booking) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5">
        <div className="max-w-lg text-center">
          <h1 className="text-4xl font-bold text-[#142d4c]">
            Payment unavailable
          </h1>

          <p className="mt-4 text-slate-600">
            {error}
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

  const isConfirmed =
    booking.bookingStatus ===
    "confirmed";

  const depositPaid =
    booking.paymentStatus ===
    "deposit-paid";

  const fullyPaid =
    booking.paymentStatus ===
    "fully-paid";

  const balancePaymentPaid =
    payments?.balance?.status ===
    "paid";

  const shouldPayBalance =
    isConfirmed &&
    depositPaid &&
    !fullyPaid &&
    !balancePaymentPaid;

  const shouldPayDeposit =
    isConfirmed &&
    !depositPaid;

  const visiblePaymentType =
    shouldPayBalance
      ? "balance"
      : "deposit";

  const visibleAmount =
    visiblePaymentType ===
    "balance"
      ? booking.balanceAmount
      : booking.depositAmount;

  const heading =
    visiblePaymentType ===
    "balance"
      ? "Pay Remaining Balance"
      : "Pay Your Deposit";

  return (
    <main className="bg-slate-50 px-5 py-16 md:py-24">
      <div className="mx-auto max-w-4xl">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#f95959]">
            Secure Payment
          </p>

          <h1 className="mt-3 text-4xl font-bold text-[#142d4c] md:text-5xl">
            {heading}
          </h1>
        </div>

        {error && (
          <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-700">
            {error}
          </div>
        )}

        {fullyPaid && (
          <div className="mt-8 rounded-2xl border border-green-200 bg-green-50 p-5">
            <p className="font-semibold text-green-900">
              Your booking is fully paid.
            </p>

            <p className="mt-2 text-sm text-green-800">
              No further payment is required.
            </p>
          </div>
        )}

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
          <section className="rounded-3xl bg-white p-7 shadow-sm md:p-9">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
              Booking details
            </p>

            <h2 className="mt-3 text-2xl font-bold text-[#142d4c]">
              {booking.resourceName}
            </h2>

            <div className="mt-7 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Guest
                </p>

                <p className="mt-1 font-semibold text-[#142d4c]">
                  {booking.customerName}
                </p>
              </div>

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
                  Total booking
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
                  Payment status
                </p>

                <p className="mt-1 font-semibold capitalize text-[#142d4c]">
                  {booking.paymentStatus}
                </p>
              </div>
            </div>
          </section>

          <aside className="h-fit rounded-3xl bg-[#142d4c] p-7 text-white shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
              Payment summary
            </p>

            <div className="mt-7 space-y-5">
              <div className="flex justify-between gap-4">
                <span className="text-slate-300">
                  Total
                </span>

                <span className="font-semibold">
                  GHS{" "}
                  {formatMoney(
                    booking.totalAmount,
                  )}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-slate-300">
                  Deposit
                </span>

                <span className="font-semibold">
                  GHS{" "}
                  {formatMoney(
                    booking.depositAmount,
                  )}
                </span>
              </div>

              <div className="flex justify-between gap-4 border-t border-white/10 pt-5">
                <span className="text-slate-300">
                  {visiblePaymentType ===
                  "balance"
                    ? "Balance due now"
                    : "Deposit due now"}
                </span>

                <span className="text-2xl font-bold">
                  GHS{" "}
                  {formatMoney(
                    visibleAmount,
                  )}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-slate-300">
                  Outstanding after this
                </span>

                <span className="font-semibold">
                  GHS{" "}
                  {formatMoney(
                    visiblePaymentType ===
                      "balance"
                      ? 0
                      : booking.balanceAmount,
                  )}
                </span>
              </div>
            </div>

            {shouldPayDeposit && (
              <button
                type="button"
                disabled={
                  paymentLoading
                }
                onClick={() =>
                  handlePayment(
                    "deposit",
                  )
                }
                className="mt-8 w-full rounded-full bg-[#f95959] px-6 py-4 font-semibold text-white hover:bg-white hover:text-[#142d4c] disabled:opacity-50"
              >
                {paymentLoading
                  ? "Starting secure checkout..."
                  : "Pay 50% Deposit"}
              </button>
            )}

            {shouldPayBalance && (
              <button
                type="button"
                disabled={
                  paymentLoading
                }
                onClick={() =>
                  handlePayment(
                    "balance",
                  )
                }
                className="mt-8 w-full rounded-full bg-[#f95959] px-6 py-4 font-semibold text-white hover:bg-white hover:text-[#142d4c] disabled:opacity-50"
              >
                {paymentLoading
                  ? "Starting secure checkout..."
                  : "Pay Remaining Balance"}
              </button>
            )}

            {fullyPaid && (
              <div className="mt-8 rounded-2xl bg-green-500/20 p-4 text-center">
                <p className="font-semibold text-green-200">
                  Fully Paid ✓
                </p>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}

export default Payment;
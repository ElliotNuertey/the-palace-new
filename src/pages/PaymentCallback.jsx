import { useEffect, useState } from "react";

import {
  Link,
  useSearchParams,
} from "react-router";

const FUNCTIONS_BASE_URL =
  import.meta.env
    .VITE_FIREBASE_FUNCTIONS_URL ||
  "http://127.0.0.1:5001/the-palace-new/us-central1";

function formatMoney(value) {
  return Number(value || 0).toLocaleString(
    "en-GH",
  );
}

function PaymentCallback() {
  const [searchParams] =
    useSearchParams();

  const reference =
    searchParams.get(
      "reference",
    );

  const [
    status,
    setStatus,
  ] = useState("checking");

  const [
    booking,
    setBooking,
  ] = useState(null);

  const [
    paymentType,
    setPaymentType,
  ] = useState(null);

  const [
    receiptNumber,
    setReceiptNumber,
  ] = useState("");

  const [
    error,
    setError,
  ] = useState("");

  useEffect(() => {
    async function verifyPayment() {
      try {
        if (!reference) {
          throw new Error(
            "No payment reference was returned.",
          );
        }

        const savedBooking =
          JSON.parse(
            localStorage.getItem(
              "palaceLastBooking",
            ) || "null",
          );

        if (!savedBooking?.id) {
          throw new Error(
            "We couldn't identify your booking.",
          );
        }

        if (!savedBooking?.email) {
          throw new Error(
            "We couldn't identify the email associated with your booking.",
          );
        }

        const response =
          await fetch(
            `${FUNCTIONS_BASE_URL}/verifyBookingPayment`,
            {
              method:
                "POST",

              headers: {
                "Content-Type":
                  "application/json",
              },

              body:
                JSON.stringify({
                  bookingId:
                    savedBooking.id,

                  email:
                    savedBooking.email,

                  reference,
                }),
            },
          );

        const result =
          await response.json();

        if (
          !response.ok ||
          !result.success ||
          !result.paid
        ) {
          throw new Error(
            result.message ||
              "Payment could not be verified.",
          );
        }

        const updatedBooking =
          {
            ...savedBooking,

            paymentStatus:
              result.paymentStatus,
          };

        localStorage.setItem(
          "palaceLastBooking",
          JSON.stringify(
            updatedBooking,
          ),
        );

        localStorage.setItem(
          "palaceReceiptLookup",
          JSON.stringify({
            bookingId:
              savedBooking.id,

            email:
              savedBooking.email,

            reference,

            paymentType:
              result.paymentType,
          }),
        );

        setBooking(
          updatedBooking,
        );

        setPaymentType(
          result.paymentType,
        );

        setReceiptNumber(
          result.receiptNumber ||
            "",
        );

        setStatus(
          "success",
        );
      } catch (err) {
        console.error(
          "Payment verification error:",
          err,
        );

        setError(
          err.message ||
            "We couldn't verify the payment.",
        );

        setStatus(
          "failed",
        );
      }
    }

    verifyPayment();
  }, [reference]);

  if (
    status ===
    "checking"
  ) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-[#142d4c]" />

          <h1 className="mt-6 text-2xl font-bold text-[#142d4c]">
            Verifying your payment...
          </h1>

          <p className="mt-3 text-slate-600">
            Please don't close this page.
          </p>
        </div>
      </main>
    );
  }

  if (
    status ===
    "failed"
  ) {
    return (
      <main className="bg-slate-50 px-5 py-16 md:py-24">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-3xl bg-white p-8 text-center shadow-sm md:p-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-3xl text-red-600">
              !
            </div>

            <h1 className="mt-6 text-4xl font-bold text-[#142d4c]">
              Payment could not be verified
            </h1>

            <p className="mt-5 leading-7 text-slate-600">
              {error}
            </p>

            <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-left">
              <p className="font-semibold text-amber-900">
                Don't pay again immediately.
              </p>

              <p className="mt-2 text-sm leading-6 text-amber-800">
                Check the transaction status before attempting another payment.
              </p>
            </div>

            <Link
              to="/"
              className="mt-8 inline-flex rounded-full bg-[#142d4c] px-7 py-3 font-semibold text-white hover:bg-[#f95959]"
            >
              Return Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const depositAmount =
    Number(
      booking?.depositAmount ||
        0,
    );

  const balanceAmount =
    Number(
      booking?.balanceAmount ||
        0,
    );

  const isBalancePayment =
    paymentType ===
    "balance";

  return (
    <main className="bg-slate-50 px-5 py-16 md:py-24">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-3xl bg-white p-8 text-center shadow-sm md:p-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-700">
            ✓
          </div>

          <p className="mt-6 text-sm font-semibold uppercase tracking-[0.25em] text-[#f95959]">
            Payment Successful
          </p>

          <h1 className="mt-3 text-4xl font-bold text-[#142d4c]">
            {isBalancePayment
              ? "Balance Paid"
              : "Deposit Received"}
          </h1>

          <p className="mt-5 leading-7 text-slate-600">
            {isBalancePayment
              ? "Your remaining balance has been successfully verified and recorded."
              : "Your 50% deposit has been successfully verified and recorded."}
          </p>

          <div className="mt-8 rounded-2xl bg-slate-50 p-6 text-left">
            <div className="space-y-5">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">
                  Booking
                </span>

                <span className="font-semibold text-[#142d4c]">
                  {booking?.resourceName ||
                    "Booking"}
                </span>
              </div>

              <div className="flex justify-between gap-4">
                <span className="text-slate-500">
                  Payment
                </span>

                <span className="font-bold text-green-600">
                  GHS{" "}
                  {formatMoney(
                    isBalancePayment
                      ? balanceAmount
                      : depositAmount,
                  )}
                </span>
              </div>

              <div className="flex justify-between gap-4 border-t border-slate-200 pt-5">
                <span className="text-slate-500">
                  Remaining balance
                </span>

                <span className="font-bold text-[#142d4c]">
                  GHS{" "}
                  {formatMoney(
                    isBalancePayment
                      ? 0
                      : balanceAmount,
                  )}
                </span>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Payment reference
                </p>

                <p className="mt-1 break-all font-semibold text-[#142d4c]">
                  {reference}
                </p>
              </div>

              {receiptNumber && (
                <div className="border-t border-slate-200 pt-5">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Receipt number
                  </p>

                  <p className="mt-1 break-all font-semibold text-[#142d4c]">
                    {receiptNumber}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-green-200 bg-green-50 p-5 text-left">
            <p className="font-semibold text-green-900">
              {isBalancePayment
                ? "Your booking is now fully paid."
                : "Your booking remains confirmed."}
            </p>

            <p className="mt-2 text-sm leading-6 text-green-800">
              {isBalancePayment
                ? "No further payment is currently outstanding."
                : `Your remaining balance is GHS ${formatMoney(
                    balanceAmount,
                  )}.`}
            </p>
          </div>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to={`/payment-receipt?bookingId=${encodeURIComponent(
                booking.id,
              )}&reference=${encodeURIComponent(
                reference,
              )}`}
              className="rounded-full bg-[#142d4c] px-7 py-3 font-semibold text-white hover:bg-[#f95959]"
            >
              View Receipt
            </Link>

            <Link
              to="/"
              className="rounded-full border border-[#142d4c] px-7 py-3 font-semibold text-[#142d4c] hover:bg-[#142d4c] hover:text-white"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

export default PaymentCallback;
import { useEffect, useState } from "react";

import {
  Link,
  useSearchParams,
} from "react-router";

import {
  getPaymentReceipt,
} from "../services/customerReceiptService";

function formatMoney(value) {
  return Number(
    value || 0,
  ).toLocaleString(
    "en-GH",
  );
}

function formatPaymentDate(value) {
  if (!value) {
    return "Payment verified";
  }

  try {
    return new Date(
      value,
    ).toLocaleString(
      "en-GH",
      {
        dateStyle: "medium",
        timeStyle: "short",
      },
    );
  } catch {
    return "Payment verified";
  }
}

function PaymentReceipt() {
  const [searchParams] =
    useSearchParams();

  const [
    receipt,
    setReceipt,
  ] = useState(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");

  const [
    bookingId,
    setBookingId,
  ] = useState(
    searchParams.get(
      "bookingId",
    ) || "",
  );

  const [
    email,
    setEmail,
  ] = useState("");

  const [
    reference,
    setReference,
  ] = useState(
    searchParams.get(
      "reference",
    ) || "",
  );

  const [
    paymentType,
    setPaymentType,
  ] = useState(
    searchParams.get(
      "type",
    ) || "",
  );

  async function loadReceipt(
    providedBookingId,
    providedEmail,
    providedReference,
    providedPaymentType,
  ) {
    try {
      setLoading(true);
      setError("");

      const result =
        await getPaymentReceipt(
          providedBookingId,
          providedEmail,
          providedReference,
          providedPaymentType,
        );

      setReceipt(result);

      localStorage.setItem(
        "palaceReceiptLookup",
        JSON.stringify({
          bookingId:
            providedBookingId,

          email:
            providedEmail,

          reference:
            providedReference,

          paymentType:
            providedPaymentType,
        }),
      );
    } catch (err) {
      console.error(
        "Receipt error:",
        err,
      );

      setError(
        err.message ||
          "Unable to retrieve receipt.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const savedLookup =
      JSON.parse(
        localStorage.getItem(
          "palaceReceiptLookup",
        ) || "null",
      );

    const savedBooking =
      JSON.parse(
        localStorage.getItem(
          "palaceLastBooking",
        ) || "null",
      );

    const initialBookingId =
      searchParams.get(
        "bookingId",
      ) ||
      savedLookup?.bookingId ||
      savedBooking?.id ||
      "";

    const initialEmail =
      savedLookup?.email ||
      savedBooking?.email ||
      "";

    const initialReference =
      searchParams.get(
        "reference",
      ) ||
      savedLookup?.reference ||
      "";

    const initialPaymentType =
      searchParams.get(
        "type",
      ) ||
      savedLookup?.paymentType ||
      "";

    setBookingId(
      initialBookingId,
    );

    setEmail(
      initialEmail,
    );

    setReference(
      initialReference,
    );

    setPaymentType(
      initialPaymentType,
    );

    if (
      initialBookingId &&
      initialEmail
    ) {
      loadReceipt(
        initialBookingId,
        initialEmail,
        initialReference,
        initialPaymentType,
      );
    } else {
      setLoading(false);
    }
  }, []);

  async function handleSubmit(
    event,
  ) {
    event.preventDefault();

    if (
      !bookingId.trim() ||
      !email.trim()
    ) {
      setError(
        "Please enter your booking ID and email.",
      );

      return;
    }

    await loadReceipt(
      bookingId.trim(),
      email.trim(),
      reference.trim(),
      paymentType,
    );
  }

  if (
    loading &&
    !receipt
  ) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-[#142d4c]" />

          <h1 className="mt-6 text-2xl font-bold text-[#142d4c]">
            Retrieving your receipt...
          </h1>

          <p className="mt-3 text-slate-600">
            Please wait.
          </p>
        </div>
      </main>
    );
  }

  if (!receipt) {
    return (
      <main className="bg-slate-100 px-5 py-12 md:py-16">
        <div className="mx-auto max-w-xl">
          <div className="mb-6">
            <Link
              to="/"
              className="text-sm font-semibold text-[#142d4c] hover:text-[#f95959]"
            >
              ← Back to The Palace New
            </Link>
          </div>

          <div className="rounded-3xl bg-white p-7 shadow-sm md:p-10">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
              Payment Receipt
            </p>

            <h1 className="mt-3 text-3xl font-bold text-[#142d4c]">
              Find your receipt
            </h1>

            <p className="mt-3 leading-7 text-slate-600">
              Enter the booking information used when you made your reservation.
            </p>

            {error && (
              <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">
                {error}
              </div>
            )}

            <form
              onSubmit={
                handleSubmit
              }
              className="mt-7 space-y-5"
            >
              <div>
                <label className="text-sm font-semibold text-slate-700">
                  Booking ID
                </label>

                <input
                  type="text"
                  value={bookingId}
                  onChange={(event) =>
                    setBookingId(
                      event.target
                        .value,
                    )
                  }
                  placeholder="Enter your booking ID"
                  className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
                />
              </div>

              <div>
                <label className="text-sm font-semibold text-slate-700">
                  Email used for booking
                </label>

                <input
                  type="email"
                  value={email}
                  onChange={(event) =>
                    setEmail(
                      event.target
                        .value,
                    )
                  }
                  placeholder="you@example.com"
                  className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#142d4c] px-6 py-4 font-semibold text-white hover:bg-[#f95959] disabled:opacity-50"
              >
                {loading
                  ? "Finding Receipt..."
                  : "Find Receipt"}
              </button>
            </form>
          </div>
        </div>
      </main>
    );
  }

  const isBalance =
    receipt.paymentType ===
    "balance";

  /*
   * A refund request is available when:
   *
   * 1. We have a verified booking ID.
   * 2. A positive payment has been recorded.
   */
  const canRequestRefund =
    Boolean(
      receipt.bookingId,
    ) &&
    Number(
      receipt.amountPaid || 0,
    ) > 0;

  return (
    <>
      <style>
        {`
          @media print {
            @page {
              size: A4;
              margin: 12mm;
            }

            html,
            body {
              margin: 0 !important;
              padding: 0 !important;
              background: #ffffff !important;
            }

            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }

            .no-print {
              display: none !important;
            }

            .receipt-page {
              min-height: auto !important;
              background: #ffffff !important;
              padding: 0 !important;
            }

            .receipt-container {
              max-width: none !important;
              width: 100% !important;
              margin: 0 !important;
            }

            .receipt-card {
              box-shadow: none !important;
              border: 1px solid #e2e8f0 !important;
              border-radius: 0 !important;
            }

            .receipt-section {
              break-inside: avoid;
              page-break-inside: avoid;
            }

            .receipt-footer {
              break-inside: avoid;
              page-break-inside: avoid;
            }
          }
        `}
      </style>

      <main className="receipt-page bg-slate-100 px-5 py-12 md:py-16">
        <div className="receipt-container mx-auto max-w-3xl">

          {/* TOP ACTIONS */}

          <div className="no-print mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Link
              to="/"
              className="text-sm font-semibold text-[#142d4c] hover:text-[#f95959]"
            >
              ← Back to The Palace New
            </Link>

            <button
              type="button"
              onClick={() =>
                window.print()
              }
              className="rounded-full bg-[#142d4c] px-6 py-3 text-sm font-semibold text-white hover:bg-[#f95959]"
            >
              Print Receipt
            </button>
          </div>

          <article className="receipt-card overflow-hidden rounded-3xl bg-white shadow-sm">

            {/* HEADER */}

            <div className="receipt-section border-b border-slate-200 px-7 py-8 md:px-10">
              <div className="flex flex-col justify-between gap-6 sm:flex-row">
                <div>
                  <p className="text-2xl font-bold text-[#142d4c]">
                    The Palace New
                  </p>

                  <p className="mt-2 text-sm text-slate-500">
                    Amanfro, Accra, Ghana
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    Booking Payment Receipt
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f95959]">
                    Receipt
                  </p>

                  <p className="mt-2 break-all text-sm font-semibold text-[#142d4c]">
                    {
                      receipt.receiptNumber
                    }
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {formatPaymentDate(
                      receipt.paymentDate,
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* PAYMENT SUCCESS */}

            <div className="receipt-section px-7 pt-8 md:px-10">
              <div className="rounded-2xl border border-green-200 bg-green-50 p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-lg font-bold text-green-700">
                    ✓
                  </div>

                  <div>
                    <p className="font-bold text-green-900">
                      Payment Successful
                    </p>

                    <p className="mt-1 text-sm text-green-800">
                      {isBalance
                        ? "Remaining balance payment verified."
                        : "Deposit payment verified."}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* CUSTOMER */}

            <section className="receipt-section px-7 pt-8 md:px-10">
              <h2 className="text-lg font-bold text-[#142d4c]">
                Customer
              </h2>

              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Name
                  </p>

                  <p className="mt-1 font-semibold text-[#142d4c]">
                    {
                      receipt.customerName
                    }
                  </p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Phone
                  </p>

                  <p className="mt-1 font-semibold text-[#142d4c]">
                    {receipt.phone ||
                      "Not provided"}
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Email
                  </p>

                  <p className="mt-1 break-all font-semibold text-[#142d4c]">
                    {receipt.email}
                  </p>
                </div>
              </div>
            </section>

            {/* BOOKING */}

            <section className="receipt-section px-7 pt-8 md:px-10">
              <h2 className="text-lg font-bold text-[#142d4c]">
                Booking
              </h2>

              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Booking ID
                  </p>

                  <p className="mt-1 break-all font-semibold text-[#142d4c]">
                    {
                      receipt.bookingId
                    }
                  </p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Resource
                  </p>

                  <p className="mt-1 font-semibold text-[#142d4c]">
                    {
                      receipt.resourceName
                    }
                  </p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Start
                  </p>

                  <p className="mt-1 font-semibold text-[#142d4c]">
                    {
                      receipt.checkIn
                    }
                  </p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    End
                  </p>

                  <p className="mt-1 font-semibold text-[#142d4c]">
                    {
                      receipt.checkOut
                    }
                  </p>
                </div>
              </div>
            </section>

            {/* PAYMENT */}

            <section className="receipt-section px-7 pb-8 pt-8 md:px-10">
              <h2 className="text-lg font-bold text-[#142d4c]">
                Payment
              </h2>

              <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
                <div className="grid grid-cols-[1fr_auto] gap-5 border-b border-slate-200 px-5 py-4">
                  <span className="text-slate-500">
                    Booking total
                  </span>

                  <span className="font-semibold text-[#142d4c]">
                    GHS{" "}
                    {formatMoney(
                      receipt.totalAmount,
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-[1fr_auto] gap-5 border-b border-slate-200 px-5 py-4">
                  <span className="text-slate-500">
                    Payment type
                  </span>

                  <span className="font-semibold capitalize text-[#142d4c]">
                    {
                      receipt.paymentType
                    }
                  </span>
                </div>

                <div className="grid grid-cols-[1fr_auto] gap-5 border-b border-slate-200 px-5 py-4">
                  <span className="text-slate-500">
                    Amount paid
                  </span>

                  <span className="text-xl font-bold text-green-600">
                    GHS{" "}
                    {formatMoney(
                      receipt.amountPaid,
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-[1fr_auto] gap-5 border-b border-slate-200 px-5 py-4">
                  <span className="text-slate-500">
                    Balance remaining
                  </span>

                  <span className="font-bold text-[#142d4c]">
                    GHS{" "}
                    {formatMoney(
                      receipt.balanceRemaining,
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-[1fr_auto] gap-5 border-b border-slate-200 px-5 py-4">
                  <span className="text-slate-500">
                    Payment method
                  </span>

                  <span className="font-semibold capitalize text-[#142d4c]">
                    {receipt.paymentMethod ||
                      "Paystack"}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 px-5 py-4">
                  <span className="text-xs uppercase tracking-wide text-slate-500">
                    Transaction reference
                  </span>

                  <span className="break-all font-semibold text-[#142d4c]">
                    {
                      receipt.reference
                    }
                  </span>
                </div>
              </div>
            </section>

            {/* REFUND ACTION */}

            {canRequestRefund && (
              <section className="no-print border-t border-slate-200 bg-red-50 px-7 py-7 md:px-10">
                <div className="rounded-2xl border border-red-200 bg-white p-5">
                  <p className="font-bold text-red-900">
                    Need a refund?
                  </p>

                  <p className="mt-2 text-sm leading-6 text-red-800">
                    You can request a refund for
                    this payment. The Palace New
                    will review your request before
                    any refund is processed.
                  </p>

                  <Link
                    to={`/refund-request?bookingId=${receipt.bookingId}`}
                    className="mt-5 inline-flex rounded-full bg-[#142d4c] px-7 py-3 font-semibold text-white hover:bg-[#f95959]"
                  >
                    Request a Refund
                  </Link>
                </div>
              </section>
            )}

            {/* FOOTER */}

            <div className="receipt-footer border-t border-slate-200 bg-slate-50 px-7 py-6 text-center md:px-10">
              <p className="text-sm font-semibold text-[#142d4c]">
                Thank you for choosing The Palace New.
              </p>

              <p className="mt-2 text-xs leading-5 text-slate-500">
                Please keep this receipt for your records.
              </p>
            </div>
          </article>
        </div>
      </main>
    </>
  );
}

export default PaymentReceipt;
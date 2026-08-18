import { useEffect, useState } from "react";

import {
  Link,
  useSearchParams,
} from "react-router";

import {
  getBookingPaymentStatus,
} from "../services/customerBookingService";

import {
  createRefundRequest,
  getRefundRequest,
} from "../services/refundService";

function formatMoney(value) {
  return Number(
    value || 0,
  ).toLocaleString(
    "en-GH",
  );
}

function RefundRequest() {
  const [searchParams] =
    useSearchParams();

  const bookingId =
    searchParams.get(
      "bookingId",
    );

  const [
    booking,
    setBooking,
  ] = useState(null);

  const [
    existingRequest,
    setExistingRequest,
  ] = useState(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  const [
    submitted,
    setSubmitted,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState("");

  const [
    reason,
    setReason,
  ] = useState("");

  const [
    customerMessage,
    setCustomerMessage,
  ] = useState("");

  const [
    amountRequested,
    setAmountRequested,
  ] = useState("");

  useEffect(() => {
    async function loadData() {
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
            "We could not identify your booking.",
          );
        }

        const result =
          await getBookingPaymentStatus(
            actualBookingId,
            email,
          );

        if (!result?.booking) {
          throw new Error(
            "We could not retrieve your booking.",
          );
        }

        setBooking(
          result.booking,
        );

        const refund =
          await getRefundRequest(
            actualBookingId,
          );

        setExistingRequest(
          refund,
        );

        const paymentStatus =
          result.booking
            .paymentStatus;

        let paidAmount = 0;

        if (
          paymentStatus ===
          "fully-paid"
        ) {
          paidAmount =
            Number(
              result.booking
                .totalAmount || 0,
            );
        } else if (
          paymentStatus ===
          "deposit-paid"
        ) {
          paidAmount =
            Number(
              result.booking
                .depositAmount || 0,
            );
        }

        setAmountRequested(
          String(paidAmount),
        );
      } catch (err) {
        console.error(
          "Refund request loading error:",
          err,
        );

        setError(
          err.message ||
            "Unable to load your refund request.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [bookingId]);

  async function handleSubmit(
    event,
  ) {
    event.preventDefault();

    setError("");

    if (!booking) {
      setError(
        "Your booking could not be found.",
      );

      return;
    }

    if (!reason) {
      setError(
        "Please select a refund reason.",
      );

      return;
    }

    const savedBooking =
      JSON.parse(
        localStorage.getItem(
          "palaceLastBooking",
        ) || "null",
      );

    const requested =
      Number(
        amountRequested,
      );

    const paid =
      booking.paymentStatus ===
      "fully-paid"
        ? Number(
            booking.totalAmount ||
              0,
          )
        : Number(
            booking.depositAmount ||
              0,
          );

    if (
      !Number.isFinite(
        requested,
      ) ||
      requested <= 0
    ) {
      setError(
        "Please enter a valid refund amount.",
      );

      return;
    }

    if (
      requested > paid
    ) {
      setError(
        "The refund amount cannot exceed the amount you have paid.",
      );

      return;
    }

    try {
      setSubmitting(true);

      await createRefundRequest({
        bookingId:
          booking.id,

        customerName:
          booking.customerName,

        customerEmail:
          booking.email ||
          savedBooking?.email,

        reason,

        customerMessage,

        amountRequested:
          requested,

        amountPaid:
          paid,
      });

      setSubmitted(true);
    } catch (err) {
      console.error(
        "Refund request submission error:",
        err,
      );

      setError(
        err.message ||
          "Unable to submit refund request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5">
        <p className="text-slate-600">
          Loading refund information...
        </p>
      </main>
    );
  }

  if (error && !booking) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5">
        <div className="max-w-lg text-center">
          <h1 className="text-3xl font-bold text-[#142d4c]">
            Unable to open refund request
          </h1>

          <p className="mt-4 text-slate-600">
            {error}
          </p>

          <Link
            to="/booking"
            className="mt-6 inline-flex rounded-full bg-[#142d4c] px-6 py-3 font-semibold text-white"
          >
            Make a Booking
          </Link>
        </div>
      </main>
    );
  }

  if (existingRequest && !submitted) {
    return (
      <main className="bg-slate-50 px-5 py-16 md:py-24">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-3xl bg-white p-8 text-center shadow-sm md:p-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-2xl text-amber-700">
              !
            </div>

            <h1 className="mt-6 text-3xl font-bold text-[#142d4c]">
              Refund Request Already Exists
            </h1>

            <p className="mt-4 leading-7 text-slate-600">
              A refund request has already
              been submitted for this booking.
            </p>

            <div className="mt-7 rounded-2xl bg-slate-50 p-5 text-left">
              <p className="text-sm text-slate-500">
                Status
              </p>

              <p className="mt-1 font-bold capitalize text-[#142d4c]">
                {
                  existingRequest.status
                }
              </p>

              <p className="mt-4 text-sm text-slate-500">
                Requested amount
              </p>

              <p className="mt-1 font-bold text-[#142d4c]">
                GHS{" "}
                {formatMoney(
                  existingRequest.amountRequested,
                )}
              </p>
            </div>

            <Link
              to={`/booking-confirmation?bookingId=${booking.id}`}
              className="mt-7 inline-flex rounded-full bg-[#142d4c] px-7 py-3 font-semibold text-white hover:bg-[#f95959]"
            >
              Back to Booking
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="bg-slate-50 px-5 py-16 md:py-24">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-3xl bg-white p-8 text-center shadow-sm md:p-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-700">
              ✓
            </div>

            <p className="mt-6 text-sm font-semibold uppercase tracking-[0.25em] text-[#f95959]">
              Refund Request
            </p>

            <h1 className="mt-3 text-3xl font-bold text-[#142d4c]">
              Request Submitted
            </h1>

            <p className="mt-5 leading-7 text-slate-600">
              Your refund request has been
              submitted to The Palace New for
              review.
            </p>

            <div className="mt-7 rounded-2xl bg-green-50 p-5 text-left">
              <p className="font-semibold text-green-900">
                Requested amount
              </p>

              <p className="mt-1 text-xl font-bold text-green-800">
                GHS{" "}
                {formatMoney(
                  amountRequested,
                )}
              </p>

              <p className="mt-3 text-sm leading-6 text-green-800">
                The request must be reviewed
                and approved by an administrator
                before any refund is processed.
              </p>
            </div>

            <Link
              to={`/booking-confirmation?bookingId=${booking.id}`}
              className="mt-7 inline-flex rounded-full bg-[#142d4c] px-7 py-3 font-semibold text-white hover:bg-[#f95959]"
            >
              Back to Booking
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const paidAmount =
    booking.paymentStatus ===
    "fully-paid"
      ? Number(
          booking.totalAmount || 0,
        )
      : Number(
          booking.depositAmount ||
            0,
        );

  const canRequestRefund =
    booking.bookingStatus ===
      "confirmed" &&
    [
      "deposit-paid",
      "fully-paid",
    ].includes(
      booking.paymentStatus,
    ) &&
    paidAmount > 0;

  if (!canRequestRefund) {
    return (
      <main className="bg-slate-50 px-5 py-16 md:py-24">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-3xl bg-white p-8 text-center shadow-sm md:p-12">
            <h1 className="text-3xl font-bold text-[#142d4c]">
              Refund Not Available
            </h1>

            <p className="mt-5 leading-7 text-slate-600">
              A refund request can only be
              submitted for a confirmed booking
              with a recorded payment.
            </p>

            <Link
              to={`/booking-confirmation?bookingId=${booking.id}`}
              className="mt-7 inline-flex rounded-full bg-[#142d4c] px-7 py-3 font-semibold text-white"
            >
              Back to Booking
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-slate-50 px-5 py-16 md:py-24">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-3xl bg-white p-8 shadow-sm md:p-12">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#f95959]">
            Customer Support
          </p>

          <h1 className="mt-3 text-4xl font-bold text-[#142d4c]">
            Request a Refund
          </h1>

          <p className="mt-4 leading-7 text-slate-600">
            Submit your request and The Palace
            New will review it before processing
            any refund.
          </p>

          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="mt-8 rounded-2xl bg-slate-50 p-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">
              Booking
            </p>

            <p className="mt-1 font-bold text-[#142d4c]">
              {booking.resourceName}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Booking ID:{" "}
              {booking.id}
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Payment status
                </p>

                <p className="mt-1 font-semibold capitalize text-[#142d4c]">
                  {
                    booking.paymentStatus
                  }
                </p>
              </div>

              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Amount paid
                </p>

                <p className="mt-1 font-semibold text-[#142d4c]">
                  GHS{" "}
                  {formatMoney(
                    paidAmount,
                  )}
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-6"
          >
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Reason for refund
              </label>

              <select
                value={reason}
                onChange={(event) =>
                  setReason(
                    event.target.value,
                  )
                }
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#142d4c]"
              >
                <option value="">
                  Select a reason
                </option>

                <option value="Change of plans">
                  Change of plans
                </option>

                <option value="Unable to travel">
                  Unable to travel
                </option>

                <option value="Emergency">
                  Emergency
                </option>

                <option value="Duplicate booking">
                  Duplicate booking
                </option>

                <option value="Other">
                  Other
                </option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Refund amount
              </label>

              <input
                type="number"
                min="1"
                max={paidAmount}
                step="0.01"
                value={
                  amountRequested
                }
                onChange={(event) =>
                  setAmountRequested(
                    event.target.value,
                  )
                }
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
              />

              <p className="mt-2 text-xs text-slate-500">
                Maximum refundable request
                amount: GHS{" "}
                {formatMoney(
                  paidAmount,
                )}
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Additional message
              </label>

              <textarea
                value={
                  customerMessage
                }
                onChange={(event) =>
                  setCustomerMessage(
                    event.target.value,
                  )
                }
                rows="5"
                placeholder="Tell us anything else we should know..."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
              />
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-800">
              Submitting a refund request does
              not automatically issue a refund.
              Your request must first be reviewed
              by The Palace New.
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#142d4c] px-6 py-4 font-semibold text-white hover:bg-[#f95959] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? "Submitting..."
                : "Submit Refund Request"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

export default RefundRequest;
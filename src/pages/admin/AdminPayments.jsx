import { useEffect, useMemo, useState } from "react";

import {
  getPayments,
  markPaymentAsPaid,
  markPaymentAsFailed,
} from "../../services/paymentService";

function formatMoney(value) {
  return Number(value || 0).toLocaleString(
    "en-GH",
  );
}

function formatDate(timestamp) {
  if (!timestamp) {
    return "—";
  }

  try {
    return timestamp
      .toDate()
      .toLocaleString("en-GH", {
        dateStyle: "medium",
        timeStyle: "short",
      });
  } catch {
    return "—";
  }
}

function statusClasses(status) {
  switch (status) {
    case "paid":
      return "bg-green-100 text-green-700";

    case "failed":
      return "bg-red-100 text-red-700";

    default:
      return "bg-amber-100 text-amber-700";
  }
}

function AdminPayments() {
  const [payments, setPayments] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [filter, setFilter] =
    useState("all");

  const [processingId, setProcessingId] =
    useState(null);

  async function loadPayments() {
    try {
      setLoading(true);
      setError("");

      const data =
        await getPayments();

      setPayments(data);
    } catch (err) {
      console.error(err);

      setError(
        "Unable to load payments.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPayments();
  }, []);

  const filteredPayments =
    useMemo(() => {
      if (filter === "all") {
        return payments;
      }

      return payments.filter(
        (payment) =>
          payment.status === filter,
      );
    }, [payments, filter]);

  const depositPaid =
    payments
      .filter(
        (payment) =>
          payment.paymentType ===
            "deposit" &&
          payment.status === "paid",
      )
      .reduce(
        (sum, payment) =>
          sum +
          Number(
            payment.amount || 0,
          ),
        0,
      );

  const balancePaid =
    payments
      .filter(
        (payment) =>
          payment.paymentType ===
            "balance" &&
          payment.status === "paid",
      )
      .reduce(
        (sum, payment) =>
          sum +
          Number(
            payment.amount || 0,
          ),
        0,
      );

  const outstanding =
    payments
      .filter(
        (payment) =>
          payment.status ===
          "unpaid",
      )
      .reduce(
        (sum, payment) =>
          sum +
          Number(
            payment.amount || 0,
          ),
        0,
      );

  async function handleMarkPaid(
    payment,
  ) {
    if (
      !window.confirm(
        `Mark GHS ${formatMoney(
          payment.amount,
        )} as paid?`,
      )
    ) {
      return;
    }

    try {
      setProcessingId(
        payment.id,
      );

      await markPaymentAsPaid(
        payment.id,
        {
          bookingId:
            payment.bookingId,

          paymentType:
            payment.paymentType,

          paymentMethod:
            "manual",

          provider:
            "manual",
        },
      );

      setSuccess(
        "Payment marked as paid and the booking was updated.",
      );

      await loadPayments();
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Unable to update payment.",
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleMarkFailed(
    payment,
  ) {
    if (
      !window.confirm(
        "Mark this payment as failed?",
      )
    ) {
      return;
    }

    try {
      setProcessingId(
        payment.id,
      );

      await markPaymentAsFailed(
        payment.id,
        payment.bookingId,
      );

      setSuccess(
        "Payment marked as failed.",
      );

      await loadPayments();
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Unable to update payment.",
      );
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
            Finance
          </p>

          <h2 className="mt-2 text-3xl font-bold text-[#142d4c]">
            Payments
          </h2>

          <p className="mt-2 text-slate-600">
            Track deposits, balances and completed payments.
          </p>
        </div>

        <button
          type="button"
          onClick={loadPayments}
          className="rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#142d4c]"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Deposits collected
          </p>

          <p className="mt-2 text-2xl font-bold text-green-600">
            GHS {formatMoney(depositPaid)}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Balances collected
          </p>

          <p className="mt-2 text-2xl font-bold text-green-600">
            GHS {formatMoney(balancePaid)}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Outstanding
          </p>

          <p className="mt-2 text-2xl font-bold text-amber-600">
            GHS {formatMoney(outstanding)}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Transactions
          </p>

          <p className="mt-2 text-3xl font-bold text-[#142d4c]">
            {payments.length}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {[
          ["all", "All"],
          ["unpaid", "Unpaid"],
          ["initiated", "Initiated"],
          ["paid", "Paid"],
          ["failed", "Failed"],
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
                  : "bg-white text-slate-600"
              }`}
            >
              {label}
            </button>
          ),
        )}
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl bg-white shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-slate-500">
            Loading payments...
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            No payment records found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-4">
                    Customer
                  </th>

                  <th className="px-5 py-4">
                    Type
                  </th>

                  <th className="px-5 py-4">
                    Booking
                  </th>

                  <th className="px-5 py-4">
                    Amount
                  </th>

                  <th className="px-5 py-4">
                    Status
                  </th>

                  <th className="px-5 py-4">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredPayments.map(
                  (payment) => (
                    <tr
                      key={payment.id}
                      className="border-b border-slate-100 last:border-0"
                    >
                      <td className="px-5 py-5">
                        <p className="font-semibold text-[#142d4c]">
                          {payment.customerName}
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                          {payment.customerEmail}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-700">
                          {payment.paymentType}
                        </span>
                      </td>

                      <td className="px-5 py-5">
                        <p className="font-semibold text-[#142d4c]">
                          {payment.resourceName}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {payment.bookingId}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <p className="font-bold text-[#142d4c]">
                          GHS{" "}
                          {formatMoney(
                            payment.amount,
                          )}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClasses(
                            payment.status,
                          )}`}
                        >
                          {payment.status}
                        </span>

                        <p className="mt-2 text-xs text-slate-500">
                          {formatDate(
                            payment.createdAt,
                          )}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        {payment.status !==
                          "paid" && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={
                                processingId ===
                                payment.id
                              }
                              onClick={() =>
                                handleMarkPaid(
                                  payment,
                                )
                              }
                              className="rounded-lg bg-[#142d4c] px-3 py-2 text-sm font-semibold text-white hover:bg-[#f95959]"
                            >
                              Mark Paid
                            </button>

                            <button
                              type="button"
                              disabled={
                                processingId ===
                                payment.id
                              }
                              onClick={() =>
                                handleMarkFailed(
                                  payment,
                                )
                              }
                              className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600"
                            >
                              Failed
                            </button>
                          </div>
                        )}

                        {payment.status ===
                          "paid" && (
                          <span className="text-sm font-semibold text-green-600">
                            ✓ Paid
                          </span>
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
  );
}

export default AdminPayments;
import { useEffect, useState } from "react";

import {
  updateRefundRequest,
  subscribeToRefundRequests,
} from "../../services/refundService";

function formatMoney(value) {
  return Number(
    value || 0,
  ).toLocaleString(
    "en-GH",
  );
}

function formatTimestamp(value) {
  if (!value) {
    return "Recently";
  }

  try {
    if (
      typeof value.toDate ===
      "function"
    ) {
      return value
        .toDate()
        .toLocaleString(
          "en-GH",
          {
            dateStyle:
              "medium",
            timeStyle:
              "short",
          },
        );
    }

    return new Date(
      value,
    ).toLocaleString(
      "en-GH",
    );
  } catch {
    return "Recently";
  }
}

function statusClasses(status) {
  switch (status) {
    case "approved":
      return "bg-blue-100 text-blue-700";

    case "processing":
      return "bg-purple-100 text-purple-700";

    case "refunded":
      return "bg-green-100 text-green-700";

    case "rejected":
      return "bg-red-100 text-red-700";

    case "pending":
    default:
      return "bg-amber-100 text-amber-700";
  }
}

function AdminRefunds() {
  const [
    requests,
    setRequests,
  ] = useState([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");

  const [
    success,
    setSuccess,
  ] = useState("");

  const [
    selectedRequest,
    setSelectedRequest,
  ] = useState(null);

  const [
    processingId,
    setProcessingId,
  ] = useState(null);

  const [
    adminNote,
    setAdminNote,
  ] = useState("");

  useEffect(() => {
    const unsubscribe =
      subscribeToRefundRequests(
        (data) => {
          setRequests(data);
          setLoading(false);

          setSelectedRequest(
            (current) => {
              if (!current) {
                return null;
              }

              return (
                data.find(
                  (item) =>
                    item.id ===
                    current.id,
                ) || null
              );
            },
          );
        },
        (listenerError) => {
          console.error(
            listenerError,
          );

          setError(
            "Unable to load refund requests.",
          );

          setLoading(false);
        },
      );

    return () => {
      unsubscribe();
    };
  }, []);

  async function handleApprove(
    request,
  ) {
    if (
      !window.confirm(
        "Approve this refund request?",
      )
    ) {
      return;
    }

    try {
      setProcessingId(
        request.id,
      );

      setError("");
      setSuccess("");

      await updateRefundRequest(
        request.id,
        {
          status:
            "approved",

          approvedAmount:
            Number(
              request.amountRequested ||
                0,
            ),

          adminNote:
            adminNote.trim() ||
            "Refund request approved for processing.",
        },
      );

      setSuccess(
        "Refund request approved. No money has been refunded yet.",
      );

      setAdminNote("");
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Unable to approve refund request.",
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleReject(
    request,
  ) {
    const note =
      adminNote.trim();

    if (!note) {
      setError(
        "Please enter an admin note explaining why the refund was rejected.",
      );

      return;
    }

    if (
      !window.confirm(
        "Reject this refund request?",
      )
    ) {
      return;
    }

    try {
      setProcessingId(
        request.id,
      );

      setError("");
      setSuccess("");

      await updateRefundRequest(
        request.id,
        {
          status:
            "rejected",

          adminNote:
            note,
        },
      );

      setSuccess(
        "Refund request rejected.",
      );

      setAdminNote("");
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Unable to reject refund request.",
      );
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div>
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
          Customer Support
        </p>

        <h1 className="mt-2 text-3xl font-bold text-[#142d4c]">
          Refund Requests
        </h1>

        <p className="mt-2 max-w-2xl text-slate-600">
          Review customer refund requests before
          any refund is processed.
        </p>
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

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Total Requests
          </p>

          <p className="mt-2 text-3xl font-bold text-[#142d4c]">
            {requests.length}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Pending
          </p>

          <p className="mt-2 text-3xl font-bold text-amber-600">
            {
              requests.filter(
                (request) =>
                  request.status ===
                  "pending",
              ).length
            }
          </p>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Approved
          </p>

          <p className="mt-2 text-3xl font-bold text-blue-600">
            {
              requests.filter(
                (request) =>
                  request.status ===
                  "approved",
              ).length
            }
          </p>
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            Loading refund requests...
          </div>
        ) : requests.length ===
          0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm">
            <h2 className="text-xl font-bold text-[#142d4c]">
              No refund requests
            </h2>

            <p className="mt-2 text-slate-500">
              Customer refund requests will appear
              here.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {requests.map(
              (request) => {
                const isProcessing =
                  processingId ===
                  request.id;

                return (
                  <article
                    key={request.id}
                    className="rounded-2xl bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusClasses(
                              request.status,
                            )}`}
                          >
                            {
                              request.status
                            }
                          </span>

                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                            {
                              request.bookingId
                            }
                          </span>
                        </div>

                        <h2 className="mt-3 text-xl font-bold text-[#142d4c]">
                          {
                            request.customerName
                          }
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                          {
                            request.customerEmail
                          }
                        </p>
                      </div>

                      <div className="lg:text-right">
                        <p className="text-sm text-slate-500">
                          Requested
                        </p>

                        <p className="mt-1 text-2xl font-bold text-[#142d4c]">
                          GHS{" "}
                          {formatMoney(
                            request.amountRequested,
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 grid gap-4 md:grid-cols-3">
                      <div className="rounded-xl bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-wide text-slate-500">
                          Reason
                        </p>

                        <p className="mt-1 font-semibold text-[#142d4c]">
                          {
                            request.reason
                          }
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-wide text-slate-500">
                          Amount Paid
                        </p>

                        <p className="mt-1 font-semibold text-[#142d4c]">
                          GHS{" "}
                          {formatMoney(
                            request.amountPaid,
                          )}
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-4">
                        <p className="text-xs uppercase tracking-wide text-slate-500">
                          Submitted
                        </p>

                        <p className="mt-1 font-semibold text-[#142d4c]">
                          {formatTimestamp(
                            request.requestedAt,
                          )}
                        </p>
                      </div>
                    </div>

                    {request.customerMessage && (
                      <div className="mt-5 rounded-xl border border-slate-200 p-4">
                        <p className="text-xs uppercase tracking-wide text-slate-500">
                          Customer message
                        </p>

                        <p className="mt-2 leading-6 text-slate-600">
                          {
                            request.customerMessage
                          }
                        </p>
                      </div>
                    )}

                    {request.adminNote && (
                      <div className="mt-5 rounded-xl bg-blue-50 p-4">
                        <p className="text-xs uppercase tracking-wide text-blue-700">
                          Admin note
                        </p>

                        <p className="mt-2 leading-6 text-blue-900">
                          {
                            request.adminNote
                          }
                        </p>
                      </div>
                    )}

                    {request.status ===
                      "pending" && (
                      <div className="mt-6 rounded-2xl border border-slate-200 p-5">
                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                          Admin note
                        </label>

                        <textarea
                          value={
                            selectedRequest?.id ===
                            request.id
                              ? adminNote
                              : ""
                          }
                          onChange={(
                            event,
                          ) => {
                            setSelectedRequest(
                              request,
                            );

                            setAdminNote(
                              event.target
                                .value,
                            );
                          }}
                          rows="3"
                          placeholder="Add a note for this request..."
                          className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
                        />

                        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-end">
                          <button
                            type="button"
                            disabled={
                              isProcessing
                            }
                            onClick={() =>
                              handleReject(
                                request,
                              )
                            }
                            className="rounded-full border border-red-200 px-6 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            {isProcessing
                              ? "Processing..."
                              : "Reject"}
                          </button>

                          <button
                            type="button"
                            disabled={
                              isProcessing
                            }
                            onClick={() =>
                              handleApprove(
                                request,
                              )
                            }
                            className="rounded-full bg-[#142d4c] px-6 py-3 text-sm font-semibold text-white hover:bg-[#f95959] disabled:opacity-50"
                          >
                            {isProcessing
                              ? "Processing..."
                              : "Approve Refund"}
                          </button>
                        </div>
                      </div>
                    )}

                    {request.status ===
                      "approved" && (
                      <div className="mt-6 rounded-2xl border border-blue-200 bg-blue-50 p-5">
                        <p className="font-semibold text-blue-900">
                          Approved for processing
                        </p>

                        <p className="mt-2 text-sm leading-6 text-blue-800">
                          No refund has been
                          processed by Paystack yet.
                          This will be handled in
                          Phase 2.
                        </p>
                      </div>
                    )}
                  </article>
                );
              },
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminRefunds;
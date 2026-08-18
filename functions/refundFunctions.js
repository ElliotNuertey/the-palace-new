const {
  onRequest,
} = require("firebase-functions/v2/https");

const {
  defineSecret,
} = require("firebase-functions/params");

const {
  getAuth,
} = require("firebase-admin/auth");

const {
  initializeApp,
} = require("firebase-admin/app");

const {
  getFirestore,
  FieldValue,
} = require("firebase-admin/firestore");

initializeApp();

const db = getFirestore();

const PAYSTACK_SECRET_KEY =
  defineSecret("PAYSTACK_SECRET_KEY");

const PAYSTACK_API_URL =
  "https://api.paystack.co";

const ADMIN_EMAIL =
  "admin@thepalacenew.local";

/*
|--------------------------------------------------------------------------
| CORS
|--------------------------------------------------------------------------
*/

function setCors(req, res) {
  const origin =
    req.headers.origin || "";

  const allowedOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ];

  if (
    allowedOrigins.includes(origin)
  ) {
    res.set(
      "Access-Control-Allow-Origin",
      origin,
    );
  }

  res.set(
    "Access-Control-Allow-Methods",
    "GET, POST, OPTIONS",
  );

  res.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization",
  );

  if (req.method === "OPTIONS") {
    res.status(204).send("");
    return true;
  }

  return false;
}

/*
|--------------------------------------------------------------------------
| Paystack request
|--------------------------------------------------------------------------
*/

async function paystackRequest(
  endpoint,
  options = {},
) {
  const secret =
    PAYSTACK_SECRET_KEY.value();

  if (!secret) {
    throw new Error(
      "Paystack secret key is not configured.",
    );
  }

  const response =
    await fetch(
      `${PAYSTACK_API_URL}${endpoint}`,
      {
        ...options,

        headers: {
          Authorization:
            `Bearer ${secret}`,

          "Content-Type":
            "application/json",

          ...(options.headers || {}),
        },
      },
    );

  const data =
    await response.json();

  if (
    !response.ok ||
    !data.status
  ) {
    throw new Error(
      data.message ||
        "Paystack request failed.",
    );
  }

  return data;
}

/*
|--------------------------------------------------------------------------
| Amount helper
|--------------------------------------------------------------------------
*/

function amountToSubunit(
  amount,
) {
  return Math.round(
    Number(amount) * 100,
  );
}

/*
|--------------------------------------------------------------------------
| Admin authentication
|--------------------------------------------------------------------------
*/

async function requireAdmin(
  req,
) {
  const authorization =
    req.headers.authorization ||
    "";

  if (
    !authorization.startsWith(
      "Bearer ",
    )
  ) {
    throw new Error(
      "Administrator authentication is required.",
    );
  }

  const idToken =
    authorization.substring(7);

  const decodedToken =
    await getAuth().verifyIdToken(
      idToken,
    );

  const isAdmin =
    decodedToken.email ===
      ADMIN_EMAIL ||
    decodedToken.admin === true ||
    decodedToken.role ===
      "admin";

  if (!isAdmin) {
    throw new Error(
      "Administrator access is required.",
    );
  }

  return decodedToken;
}

/*
|--------------------------------------------------------------------------
| Process approved refund
|--------------------------------------------------------------------------
|
| Important:
| - Refund request must already be approved.
| - Booking must exist.
| - Paid payment records must exist.
| - Payments must belong to Paystack.
| - Requested amount cannot exceed verified paid amount.
|
| For fully-paid bookings, the requested amount can be
| distributed across the deposit and balance transactions.
|--------------------------------------------------------------------------
*/

exports.processApprovedRefund =
  onRequest(
    {
      secrets: [
        PAYSTACK_SECRET_KEY,
      ],

      region:
        "us-central1",
    },

    async (req, res) => {
      if (
        setCors(req, res)
      ) {
        return;
      }

      if (
        req.method !==
        "POST"
      ) {
        return res.status(405).json({
          success: false,
          message:
            "Method not allowed.",
        });
      }

      let refundRef = null;

      try {
        await requireAdmin(req);

        const {
          refundRequestId,
        } = req.body || {};

        if (
          !refundRequestId
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Refund request ID is required.",
          });
        }

        refundRef = db
          .collection(
            "refundRequests",
          )
          .doc(
            refundRequestId,
          );

        const refundSnapshot =
          await refundRef.get();

        if (
          !refundSnapshot.exists
        ) {
          return res.status(404).json({
            success: false,
            message:
              "Refund request not found.",
          });
        }

        const refundRequest =
          refundSnapshot.data();

        /*
         * Do not process the same request twice.
         */

        if (
          refundRequest.status ===
            "processing" ||
          refundRequest.status ===
            "refunded"
        ) {
          return res.status(400).json({
            success: false,
            message:
              "This refund request has already been processed or is being processed.",
          });
        }

        if (
          refundRequest.status !==
          "approved"
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Only approved refund requests can be processed.",
          });
        }

        const bookingId =
          refundRequest.bookingId;

        if (!bookingId) {
          return res.status(400).json({
            success: false,
            message:
              "The refund request does not contain a booking ID.",
          });
        }

        const bookingRef =
          db
            .collection(
              "bookings",
            )
            .doc(
              bookingId,
            );

        const bookingSnapshot =
          await bookingRef.get();

        if (
          !bookingSnapshot.exists
        ) {
          return res.status(404).json({
            success: false,
            message:
              "Booking linked to this refund request was not found.",
          });
        }

        const booking =
          bookingSnapshot.data();

        /*
         * Find all paid payments belonging to this booking.
         */

        const paymentsSnapshot =
          await db
            .collection(
              "payments",
            )
            .where(
              "bookingId",
              "==",
              bookingId,
            )
            .where(
              "status",
              "==",
              "paid",
            )
            .get();

        if (
          paymentsSnapshot.empty
        ) {
          return res.status(400).json({
            success: false,
            message:
              "No verified paid transaction was found for this booking.",
          });
        }

        const paidPayments =
          paymentsSnapshot.docs
            .map(
              (paymentDoc) => ({
                id:
                  paymentDoc.id,

                ref:
                  paymentDoc.ref,

                ...paymentDoc.data(),
              }),
            )
            .filter(
              (payment) =>
                payment.provider ===
                "paystack" &&
                payment.providerReference,
            )
            .sort(
              (a, b) => {
                const aTime =
                  a.paidAt?.toMillis?.() ||
                  0;

                const bTime =
                  b.paidAt?.toMillis?.() ||
                  0;

                return (
                  aTime - bTime
                );
              },
            );

        if (
          paidPayments.length ===
          0
        ) {
          return res.status(400).json({
            success: false,
            message:
              "No paid Paystack transaction was found for this booking.",
          });
        }

        const amountRequested =
          Number(
            refundRequest.amountRequested ||
              refundRequest.approvedAmount ||
              0,
          );

        const totalPaid =
          paidPayments.reduce(
            (
              total,
              payment,
            ) =>
              total +
              Number(
                payment.amount ||
                  0,
              ),
            0,
          );

        if (
          !Number.isFinite(
            amountRequested,
          ) ||
          amountRequested <=
            0
        ) {
          return res.status(400).json({
            success: false,
            message:
              "The approved refund amount is invalid.",
          });
        }

        if (
          amountRequested >
          totalPaid
        ) {
          return res.status(400).json({
            success: false,
            message:
              "The approved refund amount is greater than the verified amount paid.",
          });
        }

        /*
         * Mark processing before calling Paystack.
         *
         * This prevents another admin request from starting
         * the same refund at the same time.
         */

        await refundRef.update({
          status:
            "processing",

          processingStartedAt:
            FieldValue.serverTimestamp(),

          updatedAt:
            FieldValue.serverTimestamp(),
        });

        let remaining =
          amountRequested;

        const refundTransactions =
          [];

        /*
         * Refund the requested amount across the
         * verified paid Paystack transactions.
         */

        for (
          const payment of paidPayments
        ) {
          if (
            remaining <=
            0
          ) {
            break;
          }

          const paymentAmount =
            Number(
              payment.amount ||
                0,
            );

          if (
            paymentAmount <=
            0
          ) {
            continue;
          }

          const refundAmount =
            Math.min(
              remaining,
              paymentAmount,
            );

          const response =
            await paystackRequest(
              "/refund",
              {
                method:
                  "POST",

                body:
                  JSON.stringify({
                    transaction:
                      payment.providerReference,

                    amount:
                      amountToSubunit(
                        refundAmount,
                      ),

                    currency:
                      "GHS",

                    customer_note:
                      `Refund request ${refundRequestId} for ${booking.resourceName || "booking"}`,

                    merchant_note:
                      `The Palace New approved refund for booking ${bookingId}`,
                  }),
              },
            );

          const refundData =
            response.data ||
            {};

          refundTransactions.push({
            paymentId:
              payment.id,

            paymentType:
              payment.paymentType ||
              null,

            transactionReference:
              payment.providerReference,

            amount:
              refundAmount,

            amountSubunit:
              amountToSubunit(
                refundAmount,
              ),

            paystackRefundId:
              refundData.id ||
              null,

            paystackStatus:
              refundData.status ||
              "pending",

            message:
              response.message ||
              "Refund has been queued for processing.",
          });

          remaining -=
            refundAmount;
        }

        if (
          remaining > 0
        ) {
          throw new Error(
            "The refund could not be fully allocated across the paid transactions.",
          );
        }

        await refundRef.update({
          status:
            "processing",

          approvedAmount:
            amountRequested,

          refundedAmount:
            amountRequested,

          refundTransactions,

          transactionReferences:
            refundTransactions.map(
              (item) =>
                item.transactionReference,
            ),

          paystackRefundIds:
            refundTransactions
              .map(
                (item) =>
                  item.paystackRefundId,
              )
              .filter(Boolean),

          processingCompletedAt:
            FieldValue.serverTimestamp(),

          updatedAt:
            FieldValue.serverTimestamp(),
        });

        return res.status(200).json({
          success: true,

          status:
            "processing",

          refundRequestId,

          refundedAmount:
            amountRequested,

          transactions:
            refundTransactions,

          message:
            "Refund has been submitted to Paystack for processing.",
        });
      } catch (error) {
        console.error(
          "Refund processing error:",
          error,
        );

        /*
         * If the refund document was already moved
         * into processing, mark it as failed so the
         * admin can see what happened.
         */

        if (refundRef) {
          try {
            await refundRef.update({
              status:
                "failed",

              failureReason:
                error.message ||
                "Refund processing failed.",

              updatedAt:
                FieldValue.serverTimestamp(),
            });
          } catch (
            updateError
          ) {
            console.error(
              "Unable to update refund failure status:",
              updateError,
            );
          }
        }

        const message =
          error.message ||
          "Unable to process refund.";

        const statusCode =
          message.includes(
            "Administrator",
          )
            ? 403
            : 500;

        return res
          .status(
            statusCode,
          )
          .json({
            success: false,
            message,
          });
      }
    },
  );
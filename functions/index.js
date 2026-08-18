const crypto = require("crypto");

const {
  onRequest,
} = require("firebase-functions/v2/https");

const {
  defineSecret,
  defineString,
} = require("firebase-functions/params");

const {
  initializeApp,
} = require("firebase-admin/app");

const {
  getAuth,
} = require("firebase-admin/auth");

const {
  getFirestore,
  FieldValue,
} = require("firebase-admin/firestore");

initializeApp();

const db = getFirestore();

const PAYSTACK_SECRET_KEY =
  defineSecret("PAYSTACK_SECRET_KEY");

const PALACE_APP_URL =
  defineString("PALACE_APP_URL", {
    default: "http://localhost:5173",
  });

const PAYSTACK_API_URL =
  "https://api.paystack.co";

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

function requirePost(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({
      success: false,
      message: "Method not allowed.",
    });

    return false;
  }

  return true;
}

/*
|--------------------------------------------------------------------------
| Paystack API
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

function amountToSubunit(
  amount,
) {
  return Math.round(
    Number(amount) * 100,
  );
}

/*
|--------------------------------------------------------------------------
| Payment lookup
|--------------------------------------------------------------------------
*/

async function getBookingPayment(
  bookingId,
  paymentType,
) {
  const snapshot =
    await db
      .collection("payments")
      .where(
        "bookingId",
        "==",
        bookingId,
      )
      .where(
        "paymentType",
        "==",
        paymentType,
      )
      .limit(1)
      .get();

  if (snapshot.empty) {
    return null;
  }

  const paymentDoc =
    snapshot.docs[0];

  return {
    id: paymentDoc.id,
    ref: paymentDoc.ref,
    data: paymentDoc.data(),
  };
}

/*
|--------------------------------------------------------------------------
| Create balance payment
|--------------------------------------------------------------------------
*/

async function ensureBalancePayment(
  bookingId,
  booking,
) {
  const existing =
    await getBookingPayment(
      bookingId,
      "balance",
    );

  if (existing) {
    return existing;
  }

  const paymentsRef =
    db.collection("payments");

  const paymentRef =
    await paymentsRef.add({
      bookingId,

      customerName:
        booking.customerName || "",

      customerEmail:
        booking.email || "",

      customerPhone:
        booking.phone || "",

      resourceName:
        booking.resourceName || "",

      paymentType:
        "balance",

      amount:
        Number(
          booking.balanceAmount || 0,
        ),

      currency:
        "GHS",

      status:
        "unpaid",

      paymentMethod:
        null,

      provider:
        null,

      providerReference:
        null,

      receiptNumber:
        null,

      createdAt:
        FieldValue.serverTimestamp(),

      paidAt:
        null,

      updatedAt:
        FieldValue.serverTimestamp(),
    });

  return {
    id: paymentRef.id,
    ref: paymentRef,
  };
}

/*
|--------------------------------------------------------------------------
| Server-generated receipt number
|--------------------------------------------------------------------------
*/

function createReceiptNumber(
  paymentId,
) {
  return (
    "PALACE-REC-" +
    paymentId
      .slice(0, 8)
      .toUpperCase()
  );
}

/*
|--------------------------------------------------------------------------
| GET BOOKING PAYMENT STATUS
|--------------------------------------------------------------------------
*/

exports.getBookingPaymentStatus =
  onRequest(
    async (req, res) => {
      try {
        if (
          setCors(req, res)
        ) {
          return;
        }

        if (
          !requirePost(
            req,
            res,
          )
        ) {
          return;
        }

        const {
          bookingId,
          email,
        } = req.body || {};

        if (
          !bookingId ||
          !email
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Booking ID and email are required.",
          });
        }

        const bookingRef =
          db
            .collection("bookings")
            .doc(bookingId);

        const bookingSnapshot =
          await bookingRef.get();

        if (
          !bookingSnapshot.exists
        ) {
          return res.status(404).json({
            success: false,
            message:
              "Booking not found.",
          });
        }

        const booking =
          bookingSnapshot.data();

        if (
          String(
            booking.email || "",
          )
            .trim()
            .toLowerCase() !==
          String(email)
            .trim()
            .toLowerCase()
        ) {
          return res.status(403).json({
            success: false,
            message:
              "The supplied email does not match this booking.",
          });
        }

        const depositPayment =
          await getBookingPayment(
            bookingId,
            "deposit",
          );

        const balancePayment =
          await getBookingPayment(
            bookingId,
            "balance",
          );

        return res.status(200).json({
          success: true,

          booking: {
            id:
              bookingSnapshot.id,

            customerName:
              booking.customerName ||
              "",

            email:
              booking.email ||
              "",

            bookingType:
              booking.bookingType ||
              "",

            resourceName:
              booking.resourceName ||
              "",

            checkIn:
              booking.checkIn ||
              "",

            checkOut:
              booking.checkOut ||
              "",

            guests:
              Number(
                booking.guests || 0,
              ),

            totalAmount:
              Number(
                booking.totalAmount ||
                  0,
              ),

            depositAmount:
              Number(
                booking.depositAmount ||
                  0,
              ),

            balanceAmount:
              Number(
                booking.balanceAmount ||
                  0,
              ),

            bookingStatus:
              booking.bookingStatus ||
              "pending",

            paymentStatus:
              booking.paymentStatus ||
              "unpaid",
          },

          payments: {
            deposit:
              depositPayment
                ? {
                    id:
                      depositPayment.id,

                    status:
                      depositPayment
                        .data
                        .status ||
                      "unpaid",

                    amount:
                      Number(
                        depositPayment
                          .data
                          .amount ||
                          0,
                      ),
                  }
                : null,

            balance:
              balancePayment
                ? {
                    id:
                      balancePayment.id,

                    status:
                      balancePayment
                        .data
                        .status ||
                      "unpaid",

                    amount:
                      Number(
                        balancePayment
                          .data
                          .amount ||
                          0,
                      ),
                  }
                : null,
          },
        });
      } catch (error) {
        console.error(
          "Booking status error:",
          error,
        );

        return res.status(500).json({
          success: false,
          message:
            error.message ||
            "Unable to retrieve booking status.",
        });
      }
    },
  );

/*
|--------------------------------------------------------------------------
| INITIALIZE BOOKING PAYMENT
|--------------------------------------------------------------------------
*/

exports.initializeBookingPayment =
  onRequest(
    {
      secrets: [
        PAYSTACK_SECRET_KEY,
      ],

      region:
        "us-central1",
    },

    async (req, res) => {
      try {
        if (
          setCors(req, res)
        ) {
          return;
        }

        if (
          !requirePost(
            req,
            res,
          )
        ) {
          return;
        }

        const {
          bookingId,
          email,
          paymentType,
        } = req.body || {};

        if (
          !bookingId ||
          !email ||
          !paymentType
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Booking ID, email and payment type are required.",
          });
        }

        if (
          ![
            "deposit",
            "balance",
          ].includes(
            paymentType,
          )
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Invalid payment type.",
          });
        }

        const bookingRef =
          db
            .collection("bookings")
            .doc(bookingId);

        const bookingSnapshot =
          await bookingRef.get();

        if (
          !bookingSnapshot.exists
        ) {
          return res.status(404).json({
            success: false,
            message:
              "Booking not found.",
          });
        }

        const booking =
          bookingSnapshot.data();

        if (
          String(
            booking.email || "",
          )
            .trim()
            .toLowerCase() !==
          String(email)
            .trim()
            .toLowerCase()
        ) {
          return res.status(403).json({
            success: false,
            message:
              "The supplied email does not match this booking.",
          });
        }

        if (
          booking.bookingStatus !==
          "confirmed"
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Only confirmed bookings can be paid for.",
          });
        }

        if (
          paymentType ===
            "deposit" &&
          booking.paymentStatus ===
            "deposit-paid"
        ) {
          return res.status(400).json({
            success: false,
            message:
              "The deposit has already been paid.",
          });
        }

        if (
          paymentType ===
            "balance" &&
          booking.paymentStatus !==
            "deposit-paid"
        ) {
          return res.status(400).json({
            success: false,
            message:
              "The deposit must be paid before the remaining balance.",
          });
        }

        let payment =
          await getBookingPayment(
            bookingId,
            paymentType,
          );

        if (
          paymentType ===
            "balance" &&
          !payment
        ) {
          payment =
            await ensureBalancePayment(
              bookingId,
              booking,
            );
        }

        if (!payment) {
          return res.status(404).json({
            success: false,
            message:
              "Payment record not found.",
          });
        }

        if (
          payment.data &&
          payment.data.status ===
            "paid"
        ) {
          return res.status(400).json({
            success: false,
            message:
              "This payment has already been completed.",
          });
        }

        const amount =
          paymentType ===
          "deposit"
            ? Number(
                booking.depositAmount,
              )
            : Number(
                booking.balanceAmount,
              );

        if (
          !Number.isFinite(
            amount,
          ) ||
          amount <= 0
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Invalid payment amount.",
          });
        }

        const reference =
          `PALACE-${paymentType.toUpperCase()}-${bookingId}-${Date.now()}`;

        const callbackUrl =
          `${PALACE_APP_URL.value()}/payment/callback`;

        const paystackResponse =
          await paystackRequest(
            "/transaction/initialize",
            {
              method:
                "POST",

              body:
                JSON.stringify({
                  email:
                    booking.email,

                  amount:
                    amountToSubunit(
                      amount,
                    ),

                  currency:
                    "GHS",

                  reference,

                  callback_url:
                    callbackUrl,

                  metadata: {
                    bookingId,

                    paymentId:
                      payment.id,

                    paymentType,

                    resourceName:
                      booking.resourceName,
                  },
                }),
            },
          );

        await payment.ref.update({
          provider:
            "paystack",

          providerReference:
            paystackResponse
              .data
              .reference,

          status:
            "initiated",

          updatedAt:
            FieldValue.serverTimestamp(),
        });

        return res.status(200).json({
          success: true,

          authorizationUrl:
            paystackResponse
              .data
              .authorization_url,

          reference:
            paystackResponse
              .data
              .reference,

          paymentType,
        });
      } catch (error) {
        console.error(
          "Payment initialization error:",
          error,
        );

        return res.status(500).json({
          success: false,
          message:
            error.message ||
            "Unable to initialize payment.",
        });
      }
    },
  );

/*
|--------------------------------------------------------------------------
| VERIFY BOOKING PAYMENT
|--------------------------------------------------------------------------
*/

exports.verifyBookingPayment =
  onRequest(
    {
      secrets: [
        PAYSTACK_SECRET_KEY,
      ],

      region:
        "us-central1",
    },

    async (req, res) => {
      try {
        if (
          setCors(req, res)
        ) {
          return;
        }

        if (
          !requirePost(
            req,
            res,
          )
        ) {
          return;
        }

        const {
          bookingId,
          email,
          reference,
        } = req.body || {};

        if (
          !bookingId ||
          !email ||
          !reference
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Booking ID, email and reference are required.",
          });
        }

        const bookingRef =
          db
            .collection("bookings")
            .doc(bookingId);

        const bookingSnapshot =
          await bookingRef.get();

        if (
          !bookingSnapshot.exists
        ) {
          return res.status(404).json({
            success: false,
            message:
              "Booking not found.",
          });
        }

        const booking =
          bookingSnapshot.data();

        if (
          String(
            booking.email || "",
          )
            .trim()
            .toLowerCase() !==
          String(email)
            .trim()
            .toLowerCase()
        ) {
          return res.status(403).json({
            success: false,
            message:
              "The supplied email does not match this booking.",
          });
        }

        const paystackResponse =
          await paystackRequest(
            `/transaction/verify/${encodeURIComponent(
              reference,
            )}`,
            {
              method:
                "GET",
            },
          );

        const transaction =
          paystackResponse.data;

        const metadata =
          transaction.metadata ||
          {};

        const paymentType =
          metadata.paymentType ===
          "balance"
            ? "balance"
            : "deposit";

        const payment =
          await getBookingPayment(
            bookingId,
            paymentType,
          );

        if (!payment) {
          return res.status(404).json({
            success: false,
            message:
              "Payment record not found.",
          });
        }

        if (
          payment.data
            .providerReference &&
          payment.data
            .providerReference !==
            reference
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Payment reference does not match this payment.",
          });
        }

        const expectedAmount =
          paymentType ===
          "deposit"
            ? Number(
                booking.depositAmount,
              )
            : Number(
                booking.balanceAmount,
              );

        const amountMatches =
          Number(
            transaction.amount,
          ) ===
          amountToSubunit(
            expectedAmount,
          );

        const currencyMatches =
          transaction.currency ===
          "GHS";

        const successful =
          transaction.status ===
          "success";

        if (
          !successful ||
          !amountMatches ||
          !currencyMatches
        ) {
          return res.status(400).json({
            success: false,

            paid: false,

            message:
              "Payment verification failed.",
          });
        }

        const receiptNumber =
          payment.data
            .receiptNumber ||
          createReceiptNumber(
            payment.id,
          );

        const batch =
          db.batch();

        batch.update(
          payment.ref,
          {
            status:
              "paid",

            paymentMethod:
              transaction.channel ||
              "paystack",

            provider:
              "paystack",

            providerReference:
              transaction.reference,

            providerTransactionId:
              String(
                transaction.id,
              ),

            receiptNumber,

            paidAt:
              transaction.paid_at
                ? new Date(
                    transaction.paid_at,
                  )
                : FieldValue.serverTimestamp(),

            updatedAt:
              FieldValue.serverTimestamp(),
          },
        );

        batch.update(
          bookingRef,
          {
            paymentStatus:
              paymentType ===
              "deposit"
                ? "deposit-paid"
                : "fully-paid",

            paymentMethod:
              transaction.channel ||
              "paystack",

            paymentReference:
              transaction.reference,

            updatedAt:
              FieldValue.serverTimestamp(),
          },
        );

        await batch.commit();

        if (
          paymentType ===
          "deposit"
        ) {
          await ensureBalancePayment(
            bookingId,
            booking,
          );
        }

        const finalBalance =
          paymentType ===
          "balance"
            ? 0
            : Number(
                booking.balanceAmount ||
                  0,
              );

        return res.status(200).json({
          success: true,

          paid: true,

          bookingId,

          paymentType,

          paymentStatus:
            paymentType ===
            "deposit"
              ? "deposit-paid"
              : "fully-paid",

          reference:
            transaction.reference,

          receiptNumber,

          amountPaid:
            expectedAmount,

          balanceRemaining:
            finalBalance,
        });
      } catch (error) {
        console.error(
          "Payment verification error:",
          error,
        );

        return res.status(500).json({
          success: false,
          paid: false,
          message:
            error.message ||
            "Unable to verify payment.",
        });
      }
    },
  );

/*
|--------------------------------------------------------------------------
| GET SECURE PAYMENT RECEIPT
|--------------------------------------------------------------------------
*/

exports.getPaymentReceipt =
  onRequest(
    async (req, res) => {
      try {
        if (
          setCors(req, res)
        ) {
          return;
        }

        if (
          !requirePost(
            req,
            res,
          )
        ) {
          return;
        }

        const {
          bookingId,
          email,
          reference,
          paymentType,
        } = req.body || {};

        if (
          !bookingId ||
          !email
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Booking ID and email are required.",
          });
        }

        const bookingRef =
          db
            .collection("bookings")
            .doc(bookingId);

        const bookingSnapshot =
          await bookingRef.get();

        if (
          !bookingSnapshot.exists
        ) {
          return res.status(404).json({
            success: false,
            message:
              "Booking not found.",
          });
        }

        const booking =
          bookingSnapshot.data();

        if (
          String(
            booking.email || "",
          )
            .trim()
            .toLowerCase() !==
          String(email)
            .trim()
            .toLowerCase()
        ) {
          return res.status(403).json({
            success: false,
            message:
              "The supplied email does not match this booking.",
          });
        }

        let payment = null;

        if (reference) {
          const snapshot =
            await db
              .collection(
                "payments",
              )
              .where(
                "bookingId",
                "==",
                bookingId,
              )
              .get();

          for (
            const paymentDoc of snapshot.docs
          ) {
            const data =
              paymentDoc.data();

            if (
              data.providerReference ===
                reference &&
              data.status ===
                "paid"
            ) {
              payment = {
                id:
                  paymentDoc.id,

                data,
              };

              break;
            }
          }
        } else {
          const preferredType =
            paymentType ||
            (
              booking.paymentStatus ===
              "fully-paid"
                ? "balance"
                : "deposit"
            );

          const paymentRef =
            await getBookingPayment(
              bookingId,
              preferredType,
            );

          if (
            paymentRef &&
            paymentRef.data
              .status === "paid"
          ) {
            payment = {
              id:
                paymentRef.id,

              data:
                paymentRef.data,
            };
          }
        }

        if (!payment) {
          return res.status(404).json({
            success: false,
            message:
              "A verified payment receipt could not be found.",
          });
        }

        const paymentData =
          payment.data;

        const isBalance =
          paymentData
            .paymentType ===
          "balance";

        const amountPaid =
          Number(
            paymentData.amount ||
              0,
          );

        const balanceRemaining =
          isBalance
            ? 0
            : Number(
                booking.balanceAmount ||
                  0,
              );

        let paymentDate =
          null;

        if (
          paymentData.paidAt
        ) {
          try {
            paymentDate =
              paymentData.paidAt
                .toDate()
                .toISOString();
          } catch {
            try {
              paymentDate =
                new Date(
                  paymentData.paidAt,
                ).toISOString();
            } catch {
              paymentDate =
                null;
            }
          }
        }

        return res.status(200).json({
          success: true,

          receipt: {
            receiptNumber:
              paymentData
                .receiptNumber ||
              createReceiptNumber(
                payment.id,
              ),

            bookingId,

            customerName:
              booking.customerName ||
              "",

            email:
              booking.email ||
              "",

            phone:
              booking.phone || "",

            resourceName:
              booking.resourceName ||
              "",

            checkIn:
              booking.checkIn ||
              "",

            checkOut:
              booking.checkOut ||
              "",

            totalAmount:
              Number(
                booking.totalAmount ||
                  0,
              ),

            paymentType:
              paymentData
                .paymentType ||
              "deposit",

            amountPaid,

            balanceRemaining,

            paymentMethod:
              paymentData
                .paymentMethod ||
              "Paystack",

            reference:
              paymentData
                .providerReference ||
              "",

            paymentDate,
          },
        });
      } catch (error) {
        console.error(
          "Receipt retrieval error:",
          error,
        );

        return res.status(500).json({
          success: false,
          message:
            error.message ||
            "Unable to retrieve receipt.",
        });
      }
    },
  );

/*
|--------------------------------------------------------------------------
| PAYSTACK WEBHOOK
|--------------------------------------------------------------------------
*/

exports.paystackWebhook =
  onRequest(
    {
      secrets: [
        PAYSTACK_SECRET_KEY,
      ],

      region:
        "us-central1",
    },

    async (req, res) => {
      try {
        if (
          req.method !==
          "POST"
        ) {
          return res
            .status(405)
            .send(
              "Method not allowed.",
            );
        }

        const secret =
          PAYSTACK_SECRET_KEY.value();

        const signature =
          req.headers[
            "x-paystack-signature"
          ];

        if (!signature) {
          return res
            .status(401)
            .send(
              "Missing signature.",
            );
        }

        const expectedSignature =
          crypto
            .createHmac(
              "sha512",
              secret,
            )
            .update(
              req.rawBody,
            )
            .digest("hex");

        if (
          signature !==
          expectedSignature
        ) {
          return res
            .status(401)
            .send(
              "Invalid signature.",
            );
        }

        const event =
          req.body;

        if (
          event.event !==
          "charge.success"
        ) {
          return res
            .status(200)
            .send(
              "Event ignored.",
            );
        }

        const transaction =
          event.data;

        const metadata =
          transaction.metadata ||
          {};

        const bookingId =
          metadata.bookingId;

        const paymentId =
          metadata.paymentId;

        const paymentType =
          metadata.paymentType ===
          "balance"
            ? "balance"
            : "deposit";

        if (
          !bookingId ||
          !paymentId
        ) {
          return res
            .status(200)
            .send(
              "Missing payment metadata.",
            );
        }

        const bookingRef =
          db
            .collection("bookings")
            .doc(bookingId);

        const paymentRef =
          db
            .collection("payments")
            .doc(paymentId);

        const [
          bookingSnapshot,
          paymentSnapshot,
        ] =
          await Promise.all([
            bookingRef.get(),
            paymentRef.get(),
          ]);

        if (
          !bookingSnapshot.exists ||
          !paymentSnapshot.exists
        ) {
          return res
            .status(404)
            .send(
              "Booking or payment not found.",
            );
        }

        const payment =
          paymentSnapshot.data();

        if (
          payment.status ===
          "paid"
        ) {
          return res
            .status(200)
            .send(
              "Already processed.",
            );
        }

        const booking =
          bookingSnapshot.data();

        const expectedAmount =
          paymentType ===
          "deposit"
            ? Number(
                booking.depositAmount,
              )
            : Number(
                booking.balanceAmount,
              );

        const amountMatches =
          Number(
            transaction.amount,
          ) ===
          amountToSubunit(
            expectedAmount,
          );

        const currencyMatches =
          transaction.currency ===
          "GHS";

        if (
          transaction.status !==
            "success" ||
          !amountMatches ||
          !currencyMatches
        ) {
          return res
            .status(400)
            .send(
              "Transaction validation failed.",
            );
        }

        const receiptNumber =
          payment
            .receiptNumber ||
          createReceiptNumber(
            paymentId,
          );

        const batch =
          db.batch();

        batch.update(
          paymentRef,
          {
            status:
              "paid",

            paymentMethod:
              transaction.channel ||
              "paystack",

            provider:
              "paystack",

            providerReference:
              transaction.reference,

            providerTransactionId:
              String(
                transaction.id,
              ),

            receiptNumber,

            paidAt:
              transaction.paid_at
                ? new Date(
                    transaction.paid_at,
                  )
                : FieldValue.serverTimestamp(),

            updatedAt:
              FieldValue.serverTimestamp(),
          },
        );

        batch.update(
          bookingRef,
          {
            paymentStatus:
              paymentType ===
              "deposit"
                ? "deposit-paid"
                : "fully-paid",

            paymentMethod:
              transaction.channel ||
              "paystack",

            paymentReference:
              transaction.reference,

            updatedAt:
              FieldValue.serverTimestamp(),
          },
        );

        await batch.commit();

        if (
          paymentType ===
          "deposit"
        ) {
          await ensureBalancePayment(
            bookingId,
            booking,
          );
        }

        return res
          .status(200)
          .send(
            "Payment processed.",
          );
      } catch (error) {
        console.error(
          "Paystack webhook error:",
          error,
        );

        return res
          .status(500)
          .send(
            "Webhook processing failed.",
          );
      }
    },
  );

/*
|--------------------------------------------------------------------------
| PROCESS APPROVED REFUND
|--------------------------------------------------------------------------
|
| Admin-only endpoint.
|
| Flow:
|   Approved refund request
|        -> verify admin
|        -> validate booking
|        -> find verified paid Paystack transactions
|        -> submit refund(s) to Paystack
|        -> store Paystack refund IDs and status
|
| This endpoint does NOT claim that the money has already reached
| the customer. Paystack may keep the refund in a processing/pending
| state. A later refund webhook can update the final status.
|--------------------------------------------------------------------------
*/

const ADMIN_EMAIL =
  "nuerteyelliot@gmail.com";

async function requireAdmin(req) {
  const authorization =
    req.headers.authorization || "";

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
        !requirePost(
          req,
          res,
        )
      ) {
        return;
      }

      let refundRef = null;

      try {
        await requireAdmin(req);

        const {
          refundRequestId,
        } = req.body || {};

        if (!refundRequestId) {
          return res.status(400).json({
            success: false,
            message:
              "Refund request ID is required.",
          });
        }

        refundRef =
          db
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

        if (
          refundRequest.status ===
            "processing" ||
          refundRequest.status ===
            "refunded"
        ) {
          return res.status(400).json({
            success: false,
            message:
              "This refund request has already been processed or is currently being processed.",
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
            .collection("bookings")
            .doc(bookingId);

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

        const requestedEmail =
          String(
            refundRequest.customerEmail ||
              "",
          )
            .trim()
            .toLowerCase();

        const bookingEmail =
          String(
            booking.email || "",
          )
            .trim()
            .toLowerCase();

        if (
          !requestedEmail ||
          requestedEmail !==
            bookingEmail
        ) {
          return res.status(400).json({
            success: false,
            message:
              "The refund requester does not match the booking customer.",
          });
        }

        const paymentsSnapshot =
          await db
            .collection("payments")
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
              (
                paymentDoc,
              ) => ({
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
                Boolean(
                  payment.providerReference,
                ) &&
                Number(
                  payment.amount ||
                    0,
                ) > 0,
            )
            .sort(
              (
                a,
                b,
              ) => {
                const aTime =
                  a.paidAt?.toMillis?.() ||
                  0;

                const bTime =
                  b.paidAt?.toMillis?.() ||
                  0;

                return (
                  aTime -
                  bTime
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
              "No paid Paystack transaction is available for this booking.",
          });
        }

        const requestedAmount =
          Number(
            refundRequest
              .approvedAmount ??
              refundRequest
                .amountRequested ??
              0,
          );

        if (
          !Number.isFinite(
            requestedAmount,
          ) ||
          requestedAmount <=
            0
        ) {
          return res.status(400).json({
            success: false,
            message:
              "The approved refund amount is invalid.",
          });
        }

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
          requestedAmount >
          totalPaid
        ) {
          return res.status(400).json({
            success: false,
            message:
              "The approved refund amount is greater than the verified amount paid.",
          });
        }

        /*
         * Mark the request as processing before contacting Paystack.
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
          requestedAmount;

        const refundTransactions =
          [];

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

          /*
           * Re-verify the original Paystack transaction.
           */

          const verifiedPayment =
            await paystackRequest(
              `/transaction/verify/${encodeURIComponent(
                payment.providerReference,
              )}`,
              {
                method:
                  "GET",
              },
            );

          const transaction =
            verifiedPayment.data;

          const transactionAmount =
            Number(
              transaction.amount ||
                0,
            );

          if (
            transaction.status !==
            "success"
          ) {
            continue;
          }

          if (
            transaction.currency !==
            "GHS"
          ) {
            continue;
          }

          if (
            transactionAmount !==
            amountToSubunit(
              paymentAmount,
            )
          ) {
            continue;
          }

          const refundAmount =
            Math.min(
              remaining,
              paymentAmount,
            );

          const refundResponse =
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
            refundResponse.data ||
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

            paystackMessage:
              refundResponse.message ||
              "Refund submitted to Paystack.",
          });

          remaining -=
            refundAmount;
        }

        if (
          remaining > 0
        ) {
          throw new Error(
            "The refund could not be fully allocated across verified Paystack transactions.",
          );
        }

        const refundStatuses =
          refundTransactions.map(
            (item) =>
              item.paystackStatus,
          );

        const immediatelyProcessed =
          refundStatuses.length >
            0 &&
          refundStatuses.every(
            (status) =>
              status ===
              "processed",
          );

        await refundRef.update({
          status:
            immediatelyProcessed
              ? "refunded"
              : "processing",

          approvedAmount:
            requestedAmount,

          refundedAmount:
            requestedAmount,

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
            immediatelyProcessed
              ? "refunded"
              : "processing",

          refundRequestId,

          refundedAmount:
            requestedAmount,

          transactions:
            refundTransactions,

          message:
            immediatelyProcessed
              ? "Refund processed successfully."
              : "Refund submitted to Paystack for processing.",
        });
      } catch (error) {
        console.error(
          "Refund processing error:",
          error,
        );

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
          ) ||
          message.includes(
            "authentication",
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
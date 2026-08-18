import {
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

function ensureDatabase() {
  if (!db) {
    throw new Error(
      "Firebase is not configured.",
    );
  }
}

export async function getPayments() {
  ensureDatabase();

  const paymentsRef =
    collection(db, "payments");

  const paymentsQuery = query(
    paymentsRef,
    orderBy("createdAt", "desc"),
  );

  const snapshot =
    await getDocs(paymentsQuery);

  return snapshot.docs.map(
    (document) => ({
      id: document.id,
      ...document.data(),
    }),
  );
}

export async function markPaymentAsPaid(
  paymentId,
  paymentData = {},
) {
  ensureDatabase();

  if (!paymentId) {
    throw new Error(
      "Payment ID is required.",
    );
  }

  if (!paymentData.bookingId) {
    throw new Error(
      "Booking ID is required.",
    );
  }

  const batch = writeBatch(db);

  const paymentRef = doc(
    db,
    "payments",
    paymentId,
  );

  const bookingRef = doc(
    db,
    "bookings",
    paymentData.bookingId,
  );

  const paymentType =
    paymentData.paymentType ||
    "deposit";

  batch.update(
    paymentRef,
    {
      status: "paid",

      paymentMethod:
        paymentData.paymentMethod ||
        "manual",

      provider:
        paymentData.provider ||
        "manual",

      providerReference:
        paymentData.providerReference ||
        null,

      paidAt:
        serverTimestamp(),

      updatedAt:
        serverTimestamp(),
    },
  );

  batch.update(
    bookingRef,
    {
      paymentStatus:
        paymentType ===
        "balance"
          ? "fully-paid"
          : "deposit-paid",

      paymentMethod:
        paymentData.paymentMethod ||
        "manual",

      paymentReference:
        paymentData.providerReference ||
        null,

      updatedAt:
        serverTimestamp(),
    },
  );

  await batch.commit();
}

export async function markPaymentAsFailed(
  paymentId,
  bookingId,
) {
  ensureDatabase();

  if (!paymentId || !bookingId) {
    throw new Error(
      "Payment ID and booking ID are required.",
    );
  }

  const batch = writeBatch(db);

  const paymentRef = doc(
    db,
    "payments",
    paymentId,
  );

  const bookingRef = doc(
    db,
    "bookings",
    bookingId,
  );

  batch.update(
    paymentRef,
    {
      status: "failed",
      updatedAt:
        serverTimestamp(),
    },
  );

  batch.update(
    bookingRef,
    {
      paymentStatus:
        "payment-failed",
      updatedAt:
        serverTimestamp(),
    },
  );

  await batch.commit();
}
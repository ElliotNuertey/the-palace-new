import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

/*
|--------------------------------------------------------------------------
| Create refund request
|--------------------------------------------------------------------------
*/

export async function createRefundRequest({
  bookingId,
  customerName,
  customerEmail,
  reason,
  customerMessage,
  amountRequested,
  amountPaid,
}) {
  if (!bookingId) {
    throw new Error(
      "Booking ID is required.",
    );
  }

  if (!customerEmail) {
    throw new Error(
      "Customer email is required.",
    );
  }

  if (!reason) {
    throw new Error(
      "Please provide a reason for the refund.",
    );
  }

  const requestedAmount =
    Number(
      amountRequested,
    );

  const paidAmount =
    Number(amountPaid);

  if (
    !Number.isFinite(
      requestedAmount,
    ) ||
    requestedAmount <= 0
  ) {
    throw new Error(
      "Please enter a valid refund amount.",
    );
  }

  if (
    !Number.isFinite(
      paidAmount,
    ) ||
    paidAmount <= 0
  ) {
    throw new Error(
      "There is no recorded payment available for refund.",
    );
  }

  if (
    requestedAmount >
    paidAmount
  ) {
    throw new Error(
      "The requested refund cannot be greater than the amount paid.",
    );
  }

  /*
   * One refund request per booking.
   * The document ID is deliberately the booking ID.
   */

  const refundRef = doc(
    db,
    "refundRequests",
    bookingId,
  );

  const existing =
    await getDoc(refundRef);

  if (existing.exists()) {
    const existingData =
      existing.data();

    if (
      existingData.status ===
        "pending" ||
      existingData.status ===
        "approved" ||
      existingData.status ===
        "processing" ||
      existingData.status ===
        "refunded"
    ) {
      throw new Error(
        "A refund request already exists for this booking.",
      );
    }
  }

  await setDoc(
    refundRef,
    {
      bookingId,

      customerName:
        customerName || "",

      customerEmail:
        customerEmail || "",

      reason,

      customerMessage:
        customerMessage || "",

      amountPaid:
        paidAmount,

      amountRequested:
        requestedAmount,

      status:
        "pending",

      adminNote:
        "",

      approvedAmount:
        null,

      refundReference:
        null,

      requestedAt:
        serverTimestamp(),

      updatedAt:
        serverTimestamp(),
    },
  );

  return {
    id: bookingId,

    bookingId,

    status: "pending",
  };
}

/*
|--------------------------------------------------------------------------
| Get one refund request
|--------------------------------------------------------------------------
*/

export async function getRefundRequest(
  bookingId,
) {
  if (!bookingId) {
    throw new Error(
      "Booking ID is required.",
    );
  }

  const refundRef = doc(
    db,
    "refundRequests",
    bookingId,
  );

  const snapshot =
    await getDoc(refundRef);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
}

/*
|--------------------------------------------------------------------------
| Listen to all refund requests
|--------------------------------------------------------------------------
|
| Admin only through Firestore security rules.
|--------------------------------------------------------------------------
*/

export function subscribeToRefundRequests(
  callback,
  onError,
) {
  const refundQuery =
    query(
      collection(
        db,
        "refundRequests",
      ),
      orderBy(
        "requestedAt",
        "desc",
      ),
    );

  return onSnapshot(
    refundQuery,
    (snapshot) => {
      const requests =
        snapshot.docs.map(
          (document) => ({
            id: document.id,
            ...document.data(),
          }),
        );

      callback(requests);
    },
    (error) => {
      console.error(
        "Refund requests listener error:",
        error,
      );

      if (onError) {
        onError(error);
      }
    },
  );
}

/*
|--------------------------------------------------------------------------
| Admin update
|--------------------------------------------------------------------------
*/

export async function updateRefundRequest(
  refundId,
  updates,
) {
  if (!refundId) {
    throw new Error(
      "Refund request ID is required.",
    );
  }

  const refundRef = doc(
    db,
    "refundRequests",
    refundId,
  );

  await updateDoc(
    refundRef,
    {
      ...updates,

      updatedAt:
        serverTimestamp(),
    },
  );
}
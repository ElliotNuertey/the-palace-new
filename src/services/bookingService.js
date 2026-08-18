import {
  addDoc,
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

function ensureDatabase() {
  if (!db) {
    throw new Error(
      "Firebase is not configured. Check your .env file and restart Vite.",
    );
  }
}

function rangesOverlap(
  existingStart,
  existingEnd,
  newStart,
  newEnd,
) {
  return (
    existingStart < newEnd &&
    existingEnd > newStart
  );
}

/**
 * Create a new customer booking request.
 */
export async function createBooking(
  bookingData,
) {
  ensureDatabase();

  const bookingsRef =
    collection(db, "bookings");

  const bookingPayload = {
    customerName:
      bookingData.customerName.trim(),

    phone:
      bookingData.phone.trim(),

    email:
      bookingData.email
        .trim()
        .toLowerCase(),

    bookingType:
      bookingData.bookingType,

    resourceId:
      bookingData.resourceId,

    resourceName:
      bookingData.resourceName,

    checkIn:
      bookingData.checkIn,

    checkOut:
      bookingData.checkOut,

    endDateExclusive:
      bookingData.endDateExclusive,

    guests:
      Number(bookingData.guests),

    durationUnits:
      Number(bookingData.durationUnits),

    totalAmount:
      Number(bookingData.totalAmount),

    depositAmount:
      Number(bookingData.depositAmount),

    balanceAmount:
      Number(bookingData.balanceAmount),

    customerNotes:
      bookingData.customerNotes?.trim() ||
      "",

    currency: "GHS",

    bookingStatus: "pending",

    paymentStatus: "unpaid",

    paymentMethod: null,

    paymentReference: null,

    createdAt:
      serverTimestamp(),

    updatedAt:
      serverTimestamp(),
  };

  const document =
    await addDoc(
      bookingsRef,
      bookingPayload,
    );

  return {
    id: document.id,
    ...bookingPayload,
  };
}

/**
 * Get all bookings.
 */
export async function getBookings() {
  ensureDatabase();

  const bookingsRef =
    collection(db, "bookings");

  const bookingsQuery = query(
    bookingsRef,
    orderBy("createdAt", "desc"),
  );

  const snapshot =
    await getDocs(
      bookingsQuery,
    );

  return snapshot.docs.map(
    (document) => ({
      id: document.id,
      ...document.data(),
    }),
  );
}

/**
 * Confirm booking and reserve the resource.
 */
export async function confirmBooking(
  bookingId,
) {
  ensureDatabase();

  const bookingRef = doc(
    db,
    "bookings",
    bookingId,
  );

  let confirmedBooking = null;

  await runTransaction(
    db,
    async (transaction) => {
      const bookingSnapshot =
        await transaction.get(
          bookingRef,
        );

      if (!bookingSnapshot.exists()) {
        throw new Error(
          "Booking not found.",
        );
      }

      const booking =
        bookingSnapshot.data();

      if (
        booking.bookingStatus ===
        "confirmed"
      ) {
        throw new Error(
          "This booking is already confirmed.",
        );
      }

      if (
        booking.bookingStatus ===
        "cancelled"
      ) {
        throw new Error(
          "A cancelled booking cannot be confirmed.",
        );
      }

      if (
        booking.bookingStatus ===
        "rejected"
      ) {
        throw new Error(
          "A rejected booking cannot be confirmed.",
        );
      }

      const lockRef = doc(
        db,
        "resourceLocks",
        booking.resourceId,
      );

      const lockSnapshot =
        await transaction.get(
          lockRef,
        );

      const existingRanges =
        lockSnapshot.exists() &&
        Array.isArray(
          lockSnapshot.data()
            .confirmedRanges,
        )
          ? lockSnapshot.data()
              .confirmedRanges
          : [];

      const hasOverlap =
        existingRanges.some(
          (range) =>
            rangesOverlap(
              range.startDate,
              range.endDate,
              booking.checkIn,
              booking.endDateExclusive,
            ),
        );

      if (hasOverlap) {
        throw new Error(
          "This resource is already booked for part of those dates.",
        );
      }

      const newRange = {
        bookingId,
        startDate:
          booking.checkIn,
        endDate:
          booking.endDateExclusive,
      };

      const updatedRanges = [
        ...existingRanges,
        newRange,
      ];

      if (
        lockSnapshot.exists()
      ) {
        transaction.update(
          lockRef,
          {
            confirmedRanges:
              updatedRanges,

            updatedAt:
              serverTimestamp(),
          },
        );
      } else {
        transaction.set(
          lockRef,
          {
            resourceId:
              booking.resourceId,

            resourceName:
              booking.resourceName,

            bookingType:
              booking.bookingType,

            confirmedRanges:
              updatedRanges,

            updatedAt:
              serverTimestamp(),
          },
        );
      }

      transaction.update(
        bookingRef,
        {
          bookingStatus:
            "confirmed",

          paymentStatus:
            "deposit-unpaid",

          updatedAt:
            serverTimestamp(),
        },
      );

      confirmedBooking = {
        id: bookingId,
        ...booking,
      };
    },
  );

  /*
   * Create the deposit record only after
   * the booking transaction succeeds.
   */
  if (confirmedBooking) {
    const paymentsRef =
      collection(db, "payments");

    const paymentData = {
      bookingId:
        confirmedBooking.id,

      customerName:
        confirmedBooking.customerName,

      customerEmail:
        confirmedBooking.email,

      customerPhone:
        confirmedBooking.phone,

      resourceName:
        confirmedBooking.resourceName,

      paymentType: "deposit",

      amount: Number(
        confirmedBooking.depositAmount ||
          0,
      ),

      currency: "GHS",

      status: "unpaid",

      paymentMethod: null,

      provider: null,

      providerReference: null,

      createdAt:
        serverTimestamp(),

      paidAt: null,

      updatedAt:
        serverTimestamp(),
    };

    await addDoc(
      paymentsRef,
      paymentData,
    );
  }
}

/**
 * Reject booking.
 */
export async function rejectBooking(
  bookingId,
) {
  ensureDatabase();

  const bookingRef = doc(
    db,
    "bookings",
    bookingId,
  );

  await updateDoc(
    bookingRef,
    {
      bookingStatus:
        "rejected",

      updatedAt:
        serverTimestamp(),
    },
  );
}

/**
 * Cancel confirmed booking and release resource.
 */
export async function cancelBooking(
  bookingId,
) {
  ensureDatabase();

  const bookingRef = doc(
    db,
    "bookings",
    bookingId,
  );

  await runTransaction(
    db,
    async (transaction) => {
      const bookingSnapshot =
        await transaction.get(
          bookingRef,
        );

      if (!bookingSnapshot.exists()) {
        throw new Error(
          "Booking not found.",
        );
      }

      const booking =
        bookingSnapshot.data();

      if (
        booking.bookingStatus ===
        "cancelled"
      ) {
        throw new Error(
          "This booking is already cancelled.",
        );
      }

      const lockRef = doc(
        db,
        "resourceLocks",
        booking.resourceId,
      );

      const lockSnapshot =
        await transaction.get(
          lockRef,
        );

      if (
        lockSnapshot.exists()
      ) {
        const lockData =
          lockSnapshot.data();

        const existingRanges =
          Array.isArray(
            lockData.confirmedRanges,
          )
            ? lockData.confirmedRanges
            : [];

        const updatedRanges =
          existingRanges.filter(
            (range) =>
              range.bookingId !==
              bookingId,
          );

        transaction.update(
          lockRef,
          {
            confirmedRanges:
              updatedRanges,

            updatedAt:
              serverTimestamp(),
          },
        );
      }

      transaction.update(
        bookingRef,
        {
          bookingStatus:
            "cancelled",

          updatedAt:
            serverTimestamp(),
        },
      );
    },
  );
}
import { doc, getDoc } from "firebase/firestore";

import { db } from "../firebase/firebase";

function ensureDatabase() {
  if (!db) {
    throw new Error(
      "Firebase is not configured. Check your .env file and restart Vite.",
    );
  }
}

function addOneDay(dateString) {
  const date = new Date(`${dateString}T00:00:00`);

  date.setDate(date.getDate() + 1);

  return date.toISOString().split("T")[0];
}

/**
 * Convert the customer's selected dates into
 * a half-open booking range:
 *
 * Room:
 *   Aug 20 → Aug 22
 *   occupies Aug 20 + Aug 21
 *
 * Facility:
 *   Aug 20 → Aug 20
 *   occupies Aug 20 only
 */
export function getBookingRange({
  bookingType,
  checkIn,
  checkOut,
}) {
  if (!checkIn || !checkOut) {
    return null;
  }

  if (bookingType === "room") {
    return {
      startDate: checkIn,
      endDate: checkOut,
    };
  }

  return {
    startDate: checkIn,
    endDate: addOneDay(checkOut),
  };
}

/**
 * Returns true when two date ranges overlap.
 */
function rangesOverlap(
  existingStart,
  existingEnd,
  requestedStart,
  requestedEnd,
) {
  return (
    existingStart < requestedEnd &&
    existingEnd > requestedStart
  );
}

/**
 * Check whether a resource is available.
 *
 * Only reads resourceLocks/{resourceId}.
 * That document contains reservation dates,
 * not customer information.
 */
export async function checkResourceAvailability({
  resourceId,
  bookingType,
  checkIn,
  checkOut,
}) {
  ensureDatabase();

  const range = getBookingRange({
    bookingType,
    checkIn,
    checkOut,
  });

  if (!range) {
    return {
      available: false,
      reason: "Please select valid dates.",
    };
  }

  if (range.startDate >= range.endDate) {
    return {
      available: false,
      reason:
        bookingType === "room"
          ? "Check-out must be after check-in."
          : "The end date cannot be before the start date.",
    };
  }

  const lockRef = doc(
    db,
    "resourceLocks",
    resourceId,
  );

  const snapshot = await getDoc(lockRef);

  if (!snapshot.exists()) {
    return {
      available: true,
      reason: "",
    };
  }

  const data = snapshot.data();

  const confirmedRanges =
    Array.isArray(data.confirmedRanges)
      ? data.confirmedRanges
      : [];

  const overlappingBooking =
    confirmedRanges.find((existingRange) =>
      rangesOverlap(
        existingRange.startDate,
        existingRange.endDate,
        range.startDate,
        range.endDate,
      ),
    );

  if (overlappingBooking) {
    return {
      available: false,
      reason:
        "This resource is already booked for some of those dates.",
    };
  }

  return {
    available: true,
    reason: "",
  };
}
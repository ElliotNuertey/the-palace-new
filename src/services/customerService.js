import {
  collection,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

function ensureDatabase() {
  if (!db) {
    throw new Error(
      "Firebase is not configured. Check your .env file and restart Vite.",
    );
  }
}

/**
 * Get all bookings for admin customer reporting.
 *
 * Customers are derived from bookings for now.
 * This avoids exposing a writable customer collection
 * to anonymous website visitors.
 */
async function getAllBookingsForCustomers() {
  ensureDatabase();

  const bookingsRef = collection(db, "bookings");

  const bookingsQuery = query(
    bookingsRef,
    orderBy("createdAt", "desc"),
  );

  const snapshot = await getDocs(bookingsQuery);

  return snapshot.docs.map((document) => ({
    id: document.id,
    ...document.data(),
  }));
}

/**
 * Build a customer list from booking records.
 *
 * Email is used as the unique customer identifier.
 */
export async function getCustomers() {
  const bookings = await getAllBookingsForCustomers();

  const customerMap = new Map();

  bookings.forEach((booking) => {
    const email = (booking.email || "").trim().toLowerCase();

    if (!email) {
      return;
    }

    if (!customerMap.has(email)) {
      customerMap.set(email, {
        id: email,
        name: booking.customerName || "Unknown",
        email,
        phone: booking.phone || "",
        totalBookings: 0,
        confirmedBookings: 0,
        pendingBookings: 0,
        cancelledBookings: 0,
        rejectedBookings: 0,
        totalBookingValue: 0,
        confirmedValue: 0,
        lastBookingDate: booking.createdAt || null,
        bookings: [],
      });
    }

    const customer = customerMap.get(email);

    customer.totalBookings += 1;

    customer.totalBookingValue += Number(
      booking.totalAmount || 0,
    );

    switch (booking.bookingStatus) {
      case "confirmed":
        customer.confirmedBookings += 1;
        customer.confirmedValue += Number(
          booking.totalAmount || 0,
        );
        break;

      case "pending":
        customer.pendingBookings += 1;
        break;

      case "cancelled":
        customer.cancelledBookings += 1;
        break;

      case "rejected":
        customer.rejectedBookings += 1;
        break;

      default:
        break;
    }

    if (!customer.phone && booking.phone) {
      customer.phone = booking.phone;
    }

    if (!customer.name && booking.customerName) {
      customer.name = booking.customerName;
    }

    customer.bookings.push(booking);

    if (
      booking.createdAt &&
      customer.lastBookingDate
    ) {
      try {
        const currentLatest =
          customer.lastBookingDate.toDate();

        const bookingDate =
          booking.createdAt.toDate();

        if (bookingDate > currentLatest) {
          customer.lastBookingDate =
            booking.createdAt;
        }
      } catch {
        // Leave the existing value untouched.
      }
    }
  });

  return Array.from(customerMap.values()).sort(
    (a, b) =>
      b.confirmedValue - a.confirmedValue,
  );
}

/**
 * Find one customer by email.
 */
export async function getCustomerByEmail(email) {
  const customers = await getCustomers();

  return (
    customers.find(
      (customer) =>
        customer.email ===
        email.trim().toLowerCase(),
    ) || null
  );
}
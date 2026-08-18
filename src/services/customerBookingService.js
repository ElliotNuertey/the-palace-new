const FUNCTIONS_BASE_URL =
  import.meta.env.VITE_FIREBASE_FUNCTIONS_URL ||
  "http://127.0.0.1:5001/the-palace-new/us-central1";

/**
 * Get the current booking/payment status.
 *
 * We deliberately send booking ID + email only.
 * The backend decides what information can be returned.
 */
export async function getBookingPaymentStatus(
  bookingId,
  email,
) {
  if (!bookingId || !email) {
    throw new Error(
      "Booking ID and email are required.",
    );
  }

  const response = await fetch(
    `${FUNCTIONS_BASE_URL}/getBookingPaymentStatus`,
    {
      method: "POST",

      headers: {
        "Content-Type":
          "application/json",
      },

      body: JSON.stringify({
        bookingId,
        email,
      }),
    },
  );

  const result =
    await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message ||
        "Unable to retrieve booking status.",
    );
  }

  return result;
}
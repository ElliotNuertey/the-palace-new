const FUNCTIONS_BASE_URL =
  import.meta.env
    .VITE_FIREBASE_FUNCTIONS_URL ||
  "http://127.0.0.1:5001/the-palace-new/us-central1";

export async function getPaymentReceipt(
  bookingId,
  email,
  reference = "",
  paymentType = "",
) {
  if (!bookingId || !email) {
    throw new Error(
      "Booking ID and email are required.",
    );
  }

  const response =
    await fetch(
      `${FUNCTIONS_BASE_URL}/getPaymentReceipt`,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify({
          bookingId,
          email,
          reference:
            reference || null,
          paymentType:
            paymentType || null,
        }),
      },
    );

  const result =
    await response.json();

  if (
    !response.ok ||
    !result.success
  ) {
    throw new Error(
      result.message ||
        "Unable to retrieve payment receipt.",
    );
  }

  return result.receipt;
}
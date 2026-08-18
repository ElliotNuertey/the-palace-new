/*
|--------------------------------------------------------------------------
| The Palace New - Pricing Service
|--------------------------------------------------------------------------
|
| Firestore remains the source of truth for pricing.
|
| Room:
|   pricePerNight
|
| Facility:
|   price
|
|--------------------------------------------------------------------------
*/

function toValidPrice(value) {
  const number =
    Number(value);

  if (
    !Number.isFinite(number) ||
    number < 0
  ) {
    return 0;
  }

  return number;
}

/**
 * Get room price from Firestore.
 *
 * Primary field:
 *   pricePerNight
 *
 * Fallback:
 *   price
 */
export function getRoomPrice(room) {
  if (!room) {
    return 0;
  }

  const price =
    room.pricePerNight ??
    room.price;

  return toValidPrice(price);
}

/**
 * Get facility price from Firestore.
 *
 * Primary field:
 *   price
 *
 * Fallback:
 *   pricePerDay
 */
export function getFacilityPrice(
  facility,
) {
  if (!facility) {
    return 0;
  }

  const price =
    facility.price ??
    facility.pricePerDay;

  return toValidPrice(price);
}

/**
 * Get the current resource price.
 */
export function getResourcePrice(
  resource,
  resourceType,
) {
  if (
    resourceType ===
    "room"
  ) {
    return getRoomPrice(
      resource,
    );
  }

  return getFacilityPrice(
    resource,
  );
}

/**
 * Calculate room total.
 */
export function calculateRoomTotal(
  room,
  nights,
) {
  const price =
    getRoomPrice(room);

  const duration =
    Number(nights);

  if (
    duration <= 0 ||
    !Number.isFinite(
      duration,
    )
  ) {
    return 0;
  }

  return (
    price * duration
  );
}

/**
 * Calculate facility total.
 */
export function calculateFacilityTotal(
  facility,
  days,
) {
  const price =
    getFacilityPrice(
      facility,
    );

  const duration =
    Number(days);

  if (
    duration <= 0 ||
    !Number.isFinite(
      duration,
    )
  ) {
    return 0;
  }

  return (
    price * duration
  );
}

/**
 * Calculate 50% deposit.
 */
export function calculateDeposit(
  totalAmount,
) {
  const total =
    toValidPrice(
      totalAmount,
    );

  return Math.round(
    (total * 0.5) * 100,
  ) / 100;
}

/**
 * Calculate remaining balance.
 */
export function calculateBalance(
  totalAmount,
  depositAmount,
) {
  const total =
    toValidPrice(
      totalAmount,
    );

  const deposit =
    toValidPrice(
      depositAmount,
    );

  return Math.max(
    0,
    Math.round(
      (total - deposit) *
        100,
    ) / 100,
  );
}

/**
 * Complete booking payment calculation.
 */
export function calculateBookingPayment(
  resource,
  resourceType,
  durationUnits,
) {
  const unitPrice =
    getResourcePrice(
      resource,
      resourceType,
    );

  const duration =
    Number(
      durationUnits,
    );

  let totalAmount = 0;

  if (
    Number.isFinite(
      duration,
    ) &&
    duration > 0
  ) {
    totalAmount =
      unitPrice * duration;
  }

  const depositAmount =
    calculateDeposit(
      totalAmount,
    );

  const balanceAmount =
    calculateBalance(
      totalAmount,
      depositAmount,
    );

  return {
    unitPrice,

    durationUnits:
      duration,

    totalAmount,

    depositAmount,

    balanceAmount,
  };
}
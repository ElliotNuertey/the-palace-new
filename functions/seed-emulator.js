const admin = require("firebase-admin");

// Make sure this script writes ONLY to the local Firestore emulator.
process.env.FIRESTORE_EMULATOR_HOST =
  "127.0.0.1:8080";

admin.initializeApp({
  projectId: "the-palace-new",
});

const db = admin.firestore();

const rooms = [
  {
    id: "room-1",
    name: "Standard Room 1",
    type: "Standard",
    pricePerNight: 500,
    maxGuests: 2,
    status: "available",
    description:
      "Comfortable standard room at The Palace New.",
    image: "",
  },
  {
    id: "room-2",
    name: "Standard Room 2",
    type: "Standard",
    pricePerNight: 500,
    maxGuests: 2,
    status: "available",
    description:
      "Comfortable standard room at The Palace New.",
    image: "",
  },
  {
    id: "room-3",
    name: "Standard Room 3",
    type: "Standard",
    pricePerNight: 500,
    maxGuests: 2,
    status: "available",
    description:
      "Comfortable standard room at The Palace New.",
    image: "",
  },
  {
    id: "room-4",
    name: "Standard Room 4",
    type: "Standard",
    pricePerNight: 500,
    maxGuests: 2,
    status: "available",
    description:
      "Comfortable standard room at The Palace New.",
    image: "",
  },
  {
    id: "room-5",
    name: "Standard Room 5",
    type: "Standard",
    pricePerNight: 500,
    maxGuests: 2,
    status: "available",
    description:
      "Comfortable standard room at The Palace New.",
    image: "",
  },
];

const facilities = [
  {
    id: "events-ground",
    name: "Events Ground",
    type: "Venue",
    price: 2000,
    capacity: 20,
    bookingType: "daily",
    status: "available",
    description:
      "Events Ground at The Palace New.",
    image: "",
  },
  {
    id: "entire-facility",
    name: "Entire Facility",
    type: "Private Stay",
    price: 2500,
    capacity: 12,
    bookingType: "daily",
    status: "available",
    description:
      "Private access to the entire Palace New facility.",
    image: "",
  },
];

async function seedDatabase() {
  try {
    console.log(
      "Seeding local Firestore emulator...",
    );

    const batch = db.batch();

    for (const room of rooms) {
      const roomRef = db
        .collection("rooms")
        .doc(room.id);

      batch.set(roomRef, {
        name: room.name,
        type: room.type,
        pricePerNight:
          room.pricePerNight,
        maxGuests:
          room.maxGuests,
        status: room.status,
        description:
          room.description,
        image: room.image,
      });
    }

    for (const facility of facilities) {
      const facilityRef = db
        .collection("facilities")
        .doc(facility.id);

      batch.set(facilityRef, {
        name: facility.name,
        type: facility.type,
        price: facility.price,
        capacity: facility.capacity,
        bookingType:
          facility.bookingType,
        status: facility.status,
        description:
          facility.description,
        image: facility.image,
      });
    }

    await batch.commit();

    console.log("");
    console.log(
      "✅ Local Firestore seed completed.",
    );
    console.log("");
    console.log(
      `Rooms created: ${rooms.length}`,
    );
    console.log(
      `Facilities created: ${facilities.length}`,
    );
    console.log("");
    console.log(
      "The local emulator now contains The Palace New data.",
    );

    process.exit(0);
  } catch (error) {
    console.error(
      "❌ Seed failed:",
      error,
    );

    process.exit(1);
  }
}

seedDatabase();
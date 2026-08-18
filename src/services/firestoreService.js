import {
  collection,
  getDocs,
  getDoc,
  doc,
  query,
  orderBy,
} from "firebase/firestore";

import { db } from "../firebase/firebase";

/**
 * Get all rooms from Firestore.
 */
export async function getRooms() {
  if (!db) {
    throw new Error(
      "Firebase is not configured. Check your .env file and restart Vite.",
    );
  }

  try {
    const roomsRef = collection(db, "rooms");
    const roomsQuery = query(roomsRef, orderBy("name", "asc"));
    const snapshot = await getDocs(roomsQuery);

    return snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data(),
    }));
  } catch (error) {
    console.error("Error getting rooms:", error);
    throw error;
  }
}

/**
 * Get one room by its document ID.
 */
export async function getRoomById(roomId) {
  if (!db) {
    throw new Error(
      "Firebase is not configured. Check your .env file and restart Vite.",
    );
  }

  try {
    const roomRef = doc(db, "rooms", roomId);
    const snapshot = await getDoc(roomRef);

    if (!snapshot.exists()) {
      return null;
    }

    return {
      id: snapshot.id,
      ...snapshot.data(),
    };
  } catch (error) {
    console.error("Error getting room:", error);
    throw error;
  }
}

/**
 * Get all facilities from Firestore.
 */
export async function getFacilities() {
  if (!db) {
    throw new Error(
      "Firebase is not configured. Check your .env file and restart Vite.",
    );
  }

  try {
    const facilitiesRef = collection(db, "facilities");
    const facilitiesQuery = query(
      facilitiesRef,
      orderBy("name", "asc"),
    );

    const snapshot = await getDocs(facilitiesQuery);

    return snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data(),
    }));
  } catch (error) {
    console.error("Error getting facilities:", error);
    throw error;
  }
}

/**
 * Get one facility by its document ID.
 */
export async function getFacilityById(facilityId) {
  if (!db) {
    throw new Error(
      "Firebase is not configured. Check your .env file and restart Vite.",
    );
  }

  try {
    const facilityRef = doc(db, "facilities", facilityId);
    const snapshot = await getDoc(facilityRef);

    if (!snapshot.exists()) {
      return null;
    }

    return {
      id: snapshot.id,
      ...snapshot.data(),
    };
  } catch (error) {
    console.error("Error getting facility:", error);
    throw error;
  }
}
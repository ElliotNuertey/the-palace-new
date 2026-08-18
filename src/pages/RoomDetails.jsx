import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

import {
  getRoomById,
} from "../services/firestoreService";

import {
  getRoomPrice,
} from "../services/pricingService";

function RoomDetails() {
  const { roomId } = useParams();

  const [room, setRoom] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    async function loadRoom() {
      try {
        setLoading(true);
        setError("");

        const data =
          await getRoomById(roomId);

        if (!data) {
          setError(
            "Room not found.",
          );

          return;
        }

        setRoom(data);
      } catch (err) {
        console.error(
          "Room details error:",
          err,
        );

        setError(
          "We couldn't load this room right now. Please try again.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadRoom();
  }, [roomId]);

  if (loading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center px-5">
        <p className="text-slate-600">
          Loading room...
        </p>
      </main>
    );
  }

  if (error || !room) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center px-5">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-[#142d4c]">
            {error ||
              "Room not found"}
          </h1>

          <Link
            to="/rooms"
            className="mt-6 inline-flex rounded-full bg-[#142d4c] px-6 py-3 font-semibold text-white hover:bg-[#f95959]"
          >
            Back to Rooms
          </Link>
        </div>
      </main>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Firestore is the source of truth for pricing
  |--------------------------------------------------------------------------
  */

  const pricePerNight =
    getRoomPrice(room);

  const maxGuests =
    room.maxGuests ??
    room.capacity ??
    1;

  return (
    <main>
      <section className="bg-slate-50 py-10">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <Link
            to="/rooms"
            className="text-sm font-semibold text-[#f95959] hover:text-[#142d4c]"
          >
            ← Back to Rooms
          </Link>

          <div className="mt-6 overflow-hidden rounded-3xl bg-white shadow-sm">
            {/* IMAGE */}

            <div className="bg-slate-100">
              {room.image ? (
                <img
                  src={room.image}
                  alt={room.name}
                  className="h-[450px] w-full object-cover md:h-[600px]"
                />
              ) : (
                <div className="flex h-[450px] items-center justify-center text-slate-400 md:h-[600px]">
                  No image available
                </div>
              )}
            </div>

            {/* DETAILS */}

            <div className="p-8 md:p-12">
              <span className="rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                {room.type ||
                  "Standard"}
              </span>

              <h1 className="mt-5 text-4xl font-bold text-[#142d4c] md:text-5xl">
                {room.name}
              </h1>

              <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">
                {room.description ||
                  "Comfortable accommodation at The Palace New."}
              </p>

              {/* ROOM SUMMARY */}

              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                {/* PRICE */}

                <div className="rounded-2xl bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">
                    Price per night
                  </p>

                  <p className="mt-1 text-2xl font-bold text-[#142d4c]">
                    GHS{" "}
                    {pricePerNight.toLocaleString(
                      "en-GH",
                    )}
                  </p>
                </div>

                {/* GUESTS */}

                <div className="rounded-2xl bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">
                    Maximum guests
                  </p>

                  <p className="mt-1 text-2xl font-bold text-[#142d4c]">
                    {maxGuests}
                  </p>
                </div>

                {/* STATUS */}

                <div className="rounded-2xl bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">
                    Status
                  </p>

                  <p className="mt-1 text-2xl font-bold capitalize text-[#142d4c]">
                    {room.status ||
                      "Available"}
                  </p>
                </div>
              </div>

              {/* ACTIONS */}

              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <Link
                  to={`/booking?room=${room.id}`}
                  className="rounded-full bg-[#142d4c] px-7 py-4 text-center font-semibold text-white hover:bg-[#f95959]"
                >
                  Book This Room
                </Link>

                <a
                  href="https://wa.me/233000000000"
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-[#142d4c] px-7 py-4 text-center font-semibold text-[#142d4c] hover:bg-[#142d4c] hover:text-white"
                >
                  Ask on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default RoomDetails;
import { useEffect, useState } from "react";
import { Link } from "react-router";

import { getRooms } from "../services/firestoreService";

import {
  getRoomPrice,
} from "../services/pricingService";

function Rooms() {
  const [rooms, setRooms] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    async function loadRooms() {
      try {
        setLoading(true);
        setError("");

        const data =
          await getRooms();

        setRooms(data);
      } catch (err) {
        console.error(
          "Rooms loading error:",
          err,
        );

        setError(
          "We couldn't load the rooms right now. Please try again.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadRooms();
  }, []);

  return (
    <main>
      {/* HERO */}
      <section className="bg-[#142d4c] px-5 py-20 text-white lg:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#f95959]">
            Accommodation
          </p>

          <h1 className="mt-3 text-5xl font-bold md:text-6xl">
            Our Rooms
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            Comfortable rooms designed to give you a peaceful place to relax
            during your stay.
          </p>
        </div>
      </section>

      {/* ROOMS */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          {loading && (
            <div className="rounded-2xl bg-slate-50 p-8 text-center text-slate-600">
              Loading rooms...
            </div>
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
              {error}
            </div>
          )}

          {!loading &&
            !error &&
            rooms.length === 0 && (
              <div className="rounded-2xl bg-slate-50 p-8 text-center text-slate-600">
                No rooms are currently available.
              </div>
            )}

          <div className="grid gap-8">
            {!loading &&
              !error &&
              rooms.map((room) => {
                const pricePerNight =
                  getRoomPrice(
                    room,
                  );

                return (
                  <article
                    key={room.id}
                    className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
                  >
                    <div className="grid lg:grid-cols-2">
                      {/* IMAGE */}
                      <div className="min-h-[400px] bg-slate-100">
                        {room.image ? (
                          <img
                            src={room.image}
                            alt={
                              room.name
                            }
                            className="h-full min-h-[400px] w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full min-h-[400px] items-center justify-center text-slate-400">
                            No image available
                          </div>
                        )}
                      </div>

                      {/* DETAILS */}
                      <div className="p-8 md:p-10">
                        <span className="rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                          {room.type ||
                            "Standard"}
                        </span>

                        <h2 className="mt-5 text-3xl font-bold text-[#142d4c]">
                          {room.name}
                        </h2>

                        <p className="mt-4 leading-7 text-slate-600">
                          {room.description ||
                            "Comfortable accommodation at The Palace New."}
                        </p>

                        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
                          {/* PRICE */}
                          <div className="rounded-2xl bg-slate-50 p-4">
                            <p className="text-xs uppercase tracking-wide text-slate-500">
                              Price
                            </p>

                            <p className="mt-1 font-bold text-[#142d4c]">
                              GHS{" "}
                              {pricePerNight.toLocaleString(
                                "en-GH",
                              )}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              per night
                            </p>
                          </div>

                          {/* GUESTS */}
                          <div className="rounded-2xl bg-slate-50 p-4">
                            <p className="text-xs uppercase tracking-wide text-slate-500">
                              Guests
                            </p>

                            <p className="mt-1 font-bold text-[#142d4c]">
                              {room.maxGuests ||
                                room.capacity ||
                                1}
                            </p>
                          </div>

                          {/* STATUS */}
                          <div className="rounded-2xl bg-slate-50 p-4">
                            <p className="text-xs uppercase tracking-wide text-slate-500">
                              Status
                            </p>

                            <p className="mt-1 font-bold capitalize text-[#142d4c]">
                              {room.status ||
                                "Available"}
                            </p>
                          </div>
                        </div>

                        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                          <Link
                            to={`/rooms/${room.id}`}
                            className="rounded-full bg-[#142d4c] px-6 py-3 text-center font-semibold text-white hover:bg-[#f95959]"
                          >
                            View Details
                          </Link>

                          <Link
                            to={`/booking?room=${room.id}`}
                            className="rounded-full border border-[#142d4c] px-6 py-3 text-center font-semibold text-[#142d4c] hover:bg-[#142d4c] hover:text-white"
                          >
                            Book Room
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
          </div>
        </div>
      </section>
    </main>
  );
}

export default Rooms;
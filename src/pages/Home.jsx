import { useEffect, useState } from "react";
import { Link } from "react-router";

import {
  getFacilities,
  getRooms,
} from "../services/firestoreService";

function Home() {
  const [rooms, setRooms] =
    useState([]);

  const [facilities, setFacilities] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadHomeData() {
      try {
        setLoading(true);
        setError("");

        const [
          roomsData,
          facilitiesData,
        ] = await Promise.all([
          getRooms(),
          getFacilities(),
        ]);

        if (cancelled) {
          return;
        }

        setRooms(roomsData);
        setFacilities(facilitiesData);
      } catch (err) {
        console.error(
          "Error loading homepage data:",
          err,
        );

        if (!cancelled) {
          setError(
            "We couldn't load our rooms and facilities right now.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadHomeData();

    return () => {
      cancelled = true;
    };
  }, []);

  const displayedRooms =
    rooms.slice(0, 3);

  const displayedFacilities =
    facilities.slice(0, 2);

  const heroRoom =
    rooms[0] || null;

  return (
    <main>
      {/* =========================================================
          HERO
      ========================================================= */}

      <section className="relative min-h-[720px] overflow-hidden">
        {heroRoom?.image ? (
          <img
            src={heroRoom.image}
            alt={
              heroRoom.name ||
              "The Palace New accommodation"
            }
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-slate-300" />
        )}

        <div className="absolute inset-0 bg-[#142d4c]/65" />

        <div className="relative mx-auto flex min-h-[720px] max-w-7xl items-center px-5 py-20 lg:px-8">
          <div className="max-w-3xl text-white">
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.35em] text-[#f95959]">
              Welcome to The Palace New
            </p>

            <h1 className="text-5xl font-bold leading-tight md:text-7xl">
              Your private space to
              stay, celebrate and
              relax.
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-200 md:text-xl">
              Discover comfortable
              accommodation and flexible
              event spaces in Amanfro,
              Accra.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/booking"
                className="rounded-full bg-[#f95959] px-7 py-4 text-center font-semibold text-white transition hover:bg-white hover:text-[#142d4c]"
              >
                Make a Booking
              </Link>

              <Link
                to="/rooms"
                className="rounded-full border border-white/50 bg-white/10 px-7 py-4 text-center font-semibold text-white backdrop-blur transition hover:bg-white hover:text-[#142d4c]"
              >
                Explore Rooms
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          INTRO
      ========================================================= */}

      <section className="bg-white py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 lg:grid-cols-2 lg:items-center lg:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#f95959]">
              A place to call your own
            </p>

            <h2 className="mt-4 text-4xl font-bold leading-tight text-[#142d4c] md:text-5xl">
              Comfort, privacy and
              convenience in one place.
            </h2>
          </div>

          <div>
            <p className="text-lg leading-8 text-slate-600">
              Whether you need a
              comfortable room for a short
              stay, a venue for an intimate
              event, or exclusive use of the
              entire facility, The Palace New
              gives you a simple way to book
              the space that works for you.
            </p>

            <Link
              to="/about"
              className="mt-6 inline-flex font-semibold text-[#f95959] hover:text-[#142d4c]"
            >
              Learn more about us →
            </Link>
          </div>
        </div>
      </section>

      {/* =========================================================
          ROOMS
      ========================================================= */}

      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#f95959]">
                Accommodation
              </p>

              <h2 className="mt-3 text-4xl font-bold text-[#142d4c] md:text-5xl">
                Stay comfortably
              </h2>

              <p className="mt-4 max-w-2xl leading-7 text-slate-600">
                Choose from our comfortable
                rooms and enjoy a peaceful
                stay at The Palace New.
              </p>
            </div>

            <Link
              to="/rooms"
              className="font-semibold text-[#142d4c] hover:text-[#f95959]"
            >
              View all rooms →
            </Link>
          </div>

          {loading ? (
            <div className="mt-10 rounded-3xl bg-white p-12 text-center shadow-sm">
              <p className="text-slate-500">
                Loading rooms...
              </p>
            </div>
          ) : error ? (
            <div className="mt-10 rounded-3xl border border-red-200 bg-red-50 p-10 text-center">
              <p className="text-red-700">
                {error}
              </p>
            </div>
          ) : displayedRooms.length ===
            0 ? (
            <div className="mt-10 rounded-3xl bg-white p-12 text-center shadow-sm">
              <p className="text-slate-500">
                No rooms are currently
                available.
              </p>

              <Link
                to="/rooms"
                className="mt-5 inline-flex rounded-full bg-[#142d4c] px-6 py-3 font-semibold text-white hover:bg-[#f95959]"
              >
                View Rooms
              </Link>
            </div>
          ) : (
            <div className="mt-10 grid gap-8 md:grid-cols-2 xl:grid-cols-3">
              {displayedRooms.map(
                (room) => (
                  <article
                    key={room.id}
                    className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    {/* IMAGE */}

                    <div className="relative h-72 bg-slate-100">
                      {room.image ? (
                        <img
                          src={room.image}
                          alt={room.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-slate-400">
                          No image available
                        </div>
                      )}

                      <div className="absolute left-5 top-5">
                        <span className="rounded-full bg-white/90 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[#142d4c] shadow-sm backdrop-blur">
                          {room.type ||
                            "Standard"}
                        </span>
                      </div>
                    </div>

                    {/* CONTENT */}

                    <div className="p-7">
                      <h3 className="text-2xl font-bold text-[#142d4c]">
                        {room.name}
                      </h3>

                      <p className="mt-3 line-clamp-3 leading-7 text-slate-600">
                        {room.description ||
                          "Comfortable accommodation at The Palace New."}
                      </p>

                      <div className="mt-6 grid grid-cols-2 gap-3">
                        <div className="rounded-2xl bg-slate-50 p-4">
                          <p className="text-xs uppercase tracking-wide text-slate-500">
                            Price
                          </p>

                          <p className="mt-1 font-bold text-[#142d4c]">
                            GHS{" "}
                            {Number(
                              room.pricePerNight ||
                                0,
                            ).toLocaleString()}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            per night
                          </p>
                        </div>

                        <div className="rounded-2xl bg-slate-50 p-4">
                          <p className="text-xs uppercase tracking-wide text-slate-500">
                            Guests
                          </p>

                          <p className="mt-1 font-bold text-[#142d4c]">
                            {room.maxGuests ||
                              0}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            maximum
                          </p>
                        </div>
                      </div>

                      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                        <Link
                          to={`/rooms/${room.id}`}
                          className="flex-1 rounded-full bg-[#142d4c] px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#f95959]"
                        >
                          View Room
                        </Link>

                        <Link
                          to={`/booking?room=${room.id}`}
                          className="flex-1 rounded-full border border-[#142d4c] px-5 py-3 text-center text-sm font-semibold text-[#142d4c] transition hover:bg-[#142d4c] hover:text-white"
                        >
                          Book Room
                        </Link>
                      </div>
                    </div>
                  </article>
                ),
              )}
            </div>
          )}
        </div>
      </section>

      {/* =========================================================
          FACILITIES
      ========================================================= */}

      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#f95959]">
                More than a room
              </p>

              <h2 className="mt-3 text-4xl font-bold text-[#142d4c] md:text-5xl">
                Spaces designed for
                your plans
              </h2>

              <p className="mt-4 leading-7 text-slate-600">
                From events to private
                stays, choose the space
                that fits your plans.
              </p>
            </div>

            <Link
              to="/facilities"
              className="font-semibold text-[#142d4c] hover:text-[#f95959]"
            >
              View all facilities →
            </Link>
          </div>

          {loading ? (
            <div className="mt-10 rounded-3xl bg-slate-50 p-12 text-center">
              <p className="text-slate-500">
                Loading facilities...
              </p>
            </div>
          ) : displayedFacilities.length ===
            0 ? (
            <div className="mt-10 rounded-3xl bg-slate-50 p-12 text-center">
              <p className="text-slate-500">
                No facilities are currently
                available.
              </p>

              <Link
                to="/facilities"
                className="mt-5 inline-flex rounded-full bg-[#142d4c] px-6 py-3 font-semibold text-white hover:bg-[#f95959]"
              >
                View Facilities
              </Link>
            </div>
          ) : (
            <div className="mt-10 grid gap-8 lg:grid-cols-2">
              {displayedFacilities.map(
                (facility) => (
                  <article
                    key={facility.id}
                    className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    {/* IMAGE */}

                    <div className="relative h-80 bg-slate-100">
                      {facility.image ? (
                        <img
                          src={
                            facility.image
                          }
                          alt={
                            facility.name
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-slate-400">
                          No image available
                        </div>
                      )}

                      <div className="absolute left-5 top-5">
                        <span className="rounded-full bg-white/90 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-[#142d4c] shadow-sm backdrop-blur">
                          {facility.type ||
                            "Facility"}
                        </span>
                      </div>
                    </div>

                    {/* CONTENT */}

                    <div className="p-7">
                      <h3 className="text-2xl font-bold text-[#142d4c] md:text-3xl">
                        {
                          facility.name
                        }
                      </h3>

                      <p className="mt-3 leading-7 text-slate-600">
                        {facility.description ||
                          "A flexible space at The Palace New."}
                      </p>

                      <div className="mt-6 grid gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl bg-slate-50 p-4">
                          <p className="text-xs uppercase tracking-wide text-slate-500">
                            Price
                          </p>

                          <p className="mt-1 font-bold text-[#142d4c]">
                            GHS{" "}
                            {Number(
                              facility.price ||
                                0,
                            ).toLocaleString()}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-slate-50 p-4">
                          <p className="text-xs uppercase tracking-wide text-slate-500">
                            Capacity
                          </p>

                          <p className="mt-1 font-bold text-[#142d4c]">
                            {facility.capacity ||
                              0}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-slate-50 p-4">
                          <p className="text-xs uppercase tracking-wide text-slate-500">
                            Booking
                          </p>

                          <p className="mt-1 font-bold capitalize text-[#142d4c]">
                            {facility.bookingType ||
                              "daily"}
                          </p>
                        </div>
                      </div>

                      <Link
                        to={`/booking?facility=${facility.id}`}
                        className="mt-7 block rounded-full bg-[#142d4c] px-6 py-3 text-center font-semibold text-white transition hover:bg-[#f95959]"
                      >
                        Book Space
                      </Link>
                    </div>
                  </article>
                ),
              )}
            </div>
          )}
        </div>
      </section>

      {/* =========================================================
          CTA
      ========================================================= */}

      <section className="bg-[#142d4c] py-20">
        <div className="mx-auto max-w-4xl px-5 text-center lg:px-8">
          <h2 className="text-4xl font-bold text-white md:text-5xl">
            Ready to make your booking?
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            Choose your preferred space and
            send us your booking request.
          </p>

          <Link
            to="/booking"
            className="mt-8 inline-flex rounded-full bg-[#f95959] px-8 py-4 font-semibold text-white hover:bg-white hover:text-[#142d4c]"
          >
            Book The Palace New
          </Link>
        </div>
      </section>
    </main>
  );
}

export default Home;
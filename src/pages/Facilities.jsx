import { useEffect, useState } from "react";
import { Link } from "react-router";

import { getFacilities } from "../services/firestoreService";

function Facilities() {
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadFacilities() {
      try {
        setLoading(true);

        const data = await getFacilities();

        setFacilities(data);
      } catch (err) {
        console.error(err);
        setError(
          "We couldn't load the facilities right now. Please try again.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadFacilities();
  }, []);

  return (
    <main>
      <section className="bg-[#142d4c] px-5 py-20 text-white lg:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#f95959]">
            Our spaces
          </p>

          <h1 className="mt-3 text-5xl font-bold md:text-6xl">
            Facilities
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            Flexible spaces for accommodation, events, private gatherings and
            group stays.
          </p>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          {loading && (
            <div className="rounded-2xl bg-slate-50 p-8 text-center text-slate-600">
              Loading facilities...
            </div>
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-700">
              {error}
            </div>
          )}

          {!loading && !error && facilities.length === 0 && (
            <div className="rounded-2xl bg-slate-50 p-8 text-center text-slate-600">
              No facilities are currently available.
            </div>
          )}

          <div className="grid gap-10 lg:grid-cols-2">
            {!loading &&
              !error &&
              facilities.map((facility) => (
                <article
                  key={facility.id}
                  className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="bg-slate-100">
                    {facility.image ? (
                      <img
                        src={facility.image}
                        alt={facility.name}
                        className="h-80 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-80 items-center justify-center text-slate-400">
                        No image available
                      </div>
                    )}
                  </div>

                  <div className="p-8">
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
                      {facility.type || "Facility"}
                    </p>

                    <h2 className="mt-3 text-3xl font-bold text-[#142d4c]">
                      {facility.name}
                    </h2>

                    <p className="mt-4 leading-7 text-slate-600">
                      {facility.description ||
                        `Book ${facility.name} at The Palace New.`}
                    </p>

                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      <div className="rounded-2xl bg-slate-50 p-5">
                        <p className="text-sm text-slate-500">Price</p>

                        <p className="mt-1 text-2xl font-bold text-[#142d4c]">
                          GHS{" "}
                          {Number(facility.price || 0).toLocaleString()}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-slate-50 p-5">
                        <p className="text-sm text-slate-500">
                          Capacity
                        </p>

                        <p className="mt-1 text-2xl font-bold text-[#142d4c]">
                          {facility.capacity} guests
                        </p>
                      </div>
                    </div>

                    <div className="mt-8 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm capitalize text-slate-500">
                          {facility.bookingType} booking
                        </p>

                        <p className="text-sm capitalize text-slate-500">
                          Status: {facility.status}
                        </p>
                      </div>

                      <Link
                        to={`/booking?facility=${facility.id}`}
                        className="rounded-full bg-[#142d4c] px-6 py-3 font-semibold text-white hover:bg-[#f95959]"
                      >
                        Book Now
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
          </div>
        </div>
      </section>
    </main>
  );
}

export default Facilities;
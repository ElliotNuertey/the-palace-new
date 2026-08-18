import { Link } from "react-router";

function About() {
  return (
    <main>
      <section className="bg-[#142d4c] px-5 py-20 text-white lg:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#f95959]">
            About us
          </p>

          <h1 className="mt-3 text-5xl font-bold md:text-6xl">
            Welcome to The Palace New
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            A comfortable private destination for stays, events and memorable
            moments in Amanfro, Accra.
          </p>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 lg:grid-cols-2 lg:px-8">
          <div>
            <h2 className="text-4xl font-bold text-[#142d4c]">
              A simple place for meaningful experiences.
            </h2>
          </div>

          <div className="space-y-6 text-lg leading-8 text-slate-600">
            <p>
              The Palace New is designed to provide guests with a comfortable,
              private and convenient environment for short stays, gatherings
              and special occasions.
            </p>

            <p>
              Our spaces are intentionally flexible, allowing guests to choose
              a standard room, an events ground or exclusive use of the entire
              facility.
            </p>

            <p>
              We believe booking your stay or event should be simple, clear and
              convenient.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 py-20">
        <div className="mx-auto max-w-7xl px-5 text-center lg:px-8">
          <h2 className="text-4xl font-bold text-[#142d4c]">
            Ready to experience The Palace New?
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-slate-600">
            Choose your space and send us your booking request.
          </p>

          <Link
            to="/booking"
            className="mt-7 inline-flex rounded-full bg-[#142d4c] px-7 py-4 font-semibold text-white hover:bg-[#f95959]"
          >
            Make a Booking
          </Link>
        </div>
      </section>
    </main>
  );
}

export default About;
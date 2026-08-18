import { Link } from "react-router";

function Footer() {
  return (
    <footer className="bg-[#142d4c] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        {/* BRAND */}

        <div>
          <h2 className="text-2xl font-bold">
            The Palace{" "}
            <span className="text-[#f95959]">
              New
            </span>
          </h2>

          <p className="mt-4 max-w-sm text-sm leading-7 text-slate-300">
            A comfortable destination in
            Amanfro, Accra for accommodation,
            private stays and intimate events.
          </p>
        </div>

        {/* EXPLORE */}

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[#f95959]">
            Explore
          </h3>

          <div className="flex flex-col gap-3 text-sm text-slate-300">
            <Link
              className="transition hover:text-white"
              to="/rooms"
            >
              Rooms
            </Link>

            <Link
              className="transition hover:text-white"
              to="/facilities"
            >
              Facilities
            </Link>

            <Link
              className="transition hover:text-white"
              to="/about"
            >
              About
            </Link>

            <Link
              className="transition hover:text-white"
              to="/contact"
            >
              Contact
            </Link>
          </div>
        </div>

        {/* SERVICES */}

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[#f95959]">
            Services
          </h3>

          <div className="flex flex-col gap-3 text-sm text-slate-300">
            <span>
              Standard Rooms
            </span>

            <span>
              Events Ground
            </span>

            <span>
              Entire Facility
            </span>

            <span>
              Private Bookings
            </span>
          </div>
        </div>

        {/* CONTACT */}

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[#f95959]">
            Contact
          </h3>

          <div className="space-y-3 text-sm text-slate-300">
            <p>
              Amanfro, Accra, Ghana
            </p>

            <a
              href="tel:+233542403032"
              className="block transition hover:text-white"
            >
              +233 542 403 032
            </a>

            <a
              href="mailto:thepalace161@gmail.com"
              className="block break-all transition hover:text-white"
            >
              thepalace161@gmail.com
            </a>

            <a
              href="https://wa.me/233542403032"
              target="_blank"
              rel="noreferrer"
              className="inline-block font-semibold text-[#f95959] transition hover:text-white"
            >
              Chat with us on WhatsApp →
            </a>
          </div>
        </div>
      </div>

      {/* BOTTOM BAR */}

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-sm text-slate-400 md:flex-row md:items-center md:justify-between lg:px-8">
          <p>
            ©{" "}
            {new Date().getFullYear()}{" "}
            The Palace New. Designed by
            BrandReach Strategies. All
            rights reserved.
          </p>

          <p>
            Designed for comfort and
            memorable experiences.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
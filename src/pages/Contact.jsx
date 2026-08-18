import { useState } from "react";

function Contact() {
  const [sent, setSent] =
    useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    setSent(true);
  }

  return (
    <main>
      {/* HERO */}

      <section className="bg-[#142d4c] px-5 py-20 text-white lg:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#f95959]">
            Get in touch
          </p>

          <h1 className="mt-3 text-5xl font-bold md:text-6xl">
            Contact Us
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            Have a question about accommodation,
            events or bookings? Send us a
            message.
          </p>
        </div>
      </section>

      {/* CONTACT CONTENT */}

      <section className="py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
          {/* CONTACT DETAILS */}

          <div>
            <h2 className="text-3xl font-bold text-[#142d4c]">
              Contact details
            </h2>

            <div className="mt-8 space-y-7">
              {/* LOCATION */}

              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-[#f95959]">
                  Location
                </p>

                <p className="mt-2 text-slate-600">
                  Amanfro, Accra,
                  Ghana
                </p>
              </div>

              {/* PHONE */}

              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-[#f95959]">
                  Phone
                </p>

                <a
                  href="tel:+233542403032"
                  className="mt-2 inline-block text-lg font-semibold text-[#142d4c] hover:text-[#f95959]"
                >
                  +233 542 403 032
                </a>
              </div>

              {/* EMAIL */}

              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-[#f95959]">
                  Email
                </p>

                <a
                  href="mailto:thepalace161@gmail.com"
                  className="mt-2 inline-block break-all text-lg font-semibold text-[#142d4c] hover:text-[#f95959]"
                >
                  thepalace161@gmail.com
                </a>
              </div>

              {/* WHATSAPP */}

              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-[#f95959]">
                  WhatsApp
                </p>

                <a
                  href="https://wa.me/233542403032"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-lg font-semibold text-[#142d4c] hover:text-[#f95959]"
                >
                  Chat with us on WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* CONTACT FORM */}

          <div className="rounded-3xl bg-slate-50 p-6 md:p-8">
            {sent ? (
              <div className="rounded-2xl bg-green-50 p-6 text-green-800">
                <h2 className="text-2xl font-bold">
                  Message received
                </h2>

                <p className="mt-2 leading-7">
                  Your message has been
                  captured. In the next
                  stage we will connect
                  this form to a proper
                  message service/backend.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    setSent(false)
                  }
                  className="mt-5 font-semibold text-green-900 underline"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form
                onSubmit={
                  handleSubmit
                }
                className="space-y-6"
              >
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Full name
                  </label>

                  <input
                    type="text"
                    required
                    autoComplete="name"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#142d4c] focus:ring-2 focus:ring-[#142d4c]/10"
                    placeholder="Your name"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Email
                  </label>

                  <input
                    type="email"
                    required
                    autoComplete="email"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#142d4c] focus:ring-2 focus:ring-[#142d4c]/10"
                    placeholder="you@example.com"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Message
                  </label>

                  <textarea
                    required
                    rows="6"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-[#142d4c] focus:ring-2 focus:ring-[#142d4c]/10"
                    placeholder="How can we help?"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-full bg-[#142d4c] px-6 py-4 font-semibold text-white transition hover:bg-[#f95959]"
                >
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

export default Contact;
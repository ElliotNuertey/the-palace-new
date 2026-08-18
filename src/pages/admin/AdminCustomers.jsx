import { useEffect, useMemo, useState } from "react";

import {
  getCustomers,
} from "../../services/customerService";

function formatMoney(value) {
  return Number(value || 0).toLocaleString(
    "en-GH",
  );
}

function formatDate(timestamp) {
  if (!timestamp) {
    return "—";
  }

  try {
    return timestamp.toDate().toLocaleDateString(
      "en-GH",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
      },
    );
  } catch {
    return "—";
  }
}

function statusClasses(status) {
  switch (status) {
    case "confirmed":
      return "bg-green-100 text-green-700";

    case "pending":
      return "bg-amber-100 text-amber-700";

    case "rejected":
      return "bg-red-100 text-red-700";

    case "cancelled":
      return "bg-slate-100 text-slate-600";

    default:
      return "bg-slate-100 text-slate-600";
  }
}

function AdminCustomers() {
  const [customers, setCustomers] =
    useState([]);

  const [selectedCustomer, setSelectedCustomer] =
    useState(null);

  const [search, setSearch] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  async function loadCustomers() {
    try {
      setLoading(true);
      setError("");

      const data = await getCustomers();

      setCustomers(data);

      if (selectedCustomer) {
        const updatedCustomer =
          data.find(
            (customer) =>
              customer.email ===
              selectedCustomer.email,
          );

        setSelectedCustomer(
          updatedCustomer || null,
        );
      }
    } catch (err) {
      console.error(
        "Error loading customers:",
        err,
      );

      if (
        err.code ===
        "permission-denied"
      ) {
        setError(
          "You don't have permission to view customers. Make sure you are logged in as an admin.",
        );
      } else {
        setError(
          "Unable to load customer information.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  const filteredCustomers =
    useMemo(() => {
      const searchValue =
        search.trim().toLowerCase();

      if (!searchValue) {
        return customers;
      }

      return customers.filter(
        (customer) =>
          customer.name
            .toLowerCase()
            .includes(searchValue) ||
          customer.email
            .toLowerCase()
            .includes(searchValue) ||
          customer.phone
            .toLowerCase()
            .includes(searchValue),
      );
    }, [customers, search]);

  const totalCustomers =
    customers.length;

  const totalBookings =
    customers.reduce(
      (total, customer) =>
        total + customer.totalBookings,
      0,
    );

  const totalConfirmedValue =
    customers.reduce(
      (total, customer) =>
        total + customer.confirmedValue,
      0,
    );

  const repeatCustomers =
    customers.filter(
      (customer) =>
        customer.totalBookings > 1,
    ).length;

  return (
    <div>
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
            Customer Management
          </p>

          <h2 className="mt-2 text-3xl font-bold text-[#142d4c]">
            Customers
          </h2>

          <p className="mt-2 max-w-2xl text-slate-600">
            View customers and their booking history from your reservation
            records.
          </p>
        </div>

        <button
          type="button"
          onClick={loadCustomers}
          className="rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#142d4c] hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">
          {error}
        </div>
      )}

      {/* STATS */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Customers
          </p>

          <p className="mt-2 text-3xl font-bold text-[#142d4c]">
            {totalCustomers}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Total bookings
          </p>

          <p className="mt-2 text-3xl font-bold text-[#142d4c]">
            {totalBookings}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Repeat customers
          </p>

          <p className="mt-2 text-3xl font-bold text-[#142d4c]">
            {repeatCustomers}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-slate-500">
            Confirmed booking value
          </p>

          <p className="mt-2 text-2xl font-bold text-[#142d4c]">
            GHS {formatMoney(totalConfirmedValue)}
          </p>
        </div>
      </div>

      {/* SEARCH */}
      <div className="mt-8 rounded-2xl bg-white p-5 shadow-sm">
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          Search customers
        </label>

        <input
          type="search"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder="Search by name, email or phone..."
          className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#142d4c]"
        />
      </div>

      {/* CUSTOMER LIST */}
      <div className="mt-8 grid gap-8 xl:grid-cols-[1fr_420px]">
        <div className="rounded-2xl bg-white shadow-sm">
          {loading ? (
            <div className="p-12 text-center text-slate-500">
              Loading customers...
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="p-12 text-center">
              <h3 className="text-xl font-bold text-[#142d4c]">
                No customers found
              </h3>

              <p className="mt-2 text-slate-500">
                Customers will appear here after they submit booking requests.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-4">
                      Customer
                    </th>

                    <th className="px-5 py-4">
                      Bookings
                    </th>

                    <th className="px-5 py-4">
                      Confirmed value
                    </th>

                    <th className="px-5 py-4">
                      Last booking
                    </th>

                    <th className="px-5 py-4">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCustomers.map(
                    (customer) => (
                      <tr
                        key={customer.id}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-5 py-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#142d4c] text-sm font-bold text-white">
                              {customer.name
                                .charAt(0)
                                .toUpperCase()}
                            </div>

                            <div>
                              <p className="font-semibold text-[#142d4c]">
                                {customer.name}
                              </p>

                              <p className="mt-1 text-sm text-slate-500">
                                {customer.email}
                              </p>

                              <p className="mt-1 text-sm text-slate-500">
                                {customer.phone ||
                                  "No phone"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-5">
                          <p className="font-semibold text-[#142d4c]">
                            {customer.totalBookings}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {
                              customer.confirmedBookings
                            }{" "}
                            confirmed
                          </p>
                        </td>

                        <td className="px-5 py-5">
                          <p className="font-semibold text-[#142d4c]">
                            GHS{" "}
                            {formatMoney(
                              customer.confirmedValue,
                            )}
                          </p>
                        </td>

                        <td className="px-5 py-5 text-sm text-slate-600">
                          {formatDate(
                            customer.lastBookingDate,
                          )}
                        </td>

                        <td className="px-5 py-5">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedCustomer(
                                customer,
                              )
                            }
                            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-[#142d4c] hover:bg-slate-50"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* CUSTOMER DETAIL */}
        <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm xl:sticky xl:top-28">
          {!selectedCustomer ? (
            <div className="py-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-400">
                👤
              </div>

              <h3 className="mt-4 font-bold text-[#142d4c]">
                Select a customer
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Click "View" on a customer to see their complete booking
                history.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
                    Customer
                  </p>

                  <h3 className="mt-2 text-2xl font-bold text-[#142d4c]">
                    {selectedCustomer.name}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedCustomer(null)
                  }
                  className="text-slate-400 hover:text-[#142d4c]"
                >
                  ✕
                </button>
              </div>

              <div className="mt-6 space-y-3 rounded-2xl bg-slate-50 p-5">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Email
                  </p>

                  <p className="mt-1 break-all text-sm font-semibold text-[#142d4c]">
                    {selectedCustomer.email}
                  </p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">
                    Phone
                  </p>

                  <p className="mt-1 text-sm font-semibold text-[#142d4c]">
                    {selectedCustomer.phone ||
                      "Not provided"}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-500">
                    Total bookings
                  </p>

                  <p className="mt-1 text-xl font-bold text-[#142d4c]">
                    {selectedCustomer.totalBookings}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-500">
                    Confirmed
                  </p>

                  <p className="mt-1 text-xl font-bold text-green-600">
                    {selectedCustomer.confirmedBookings}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-500">
                    Confirmed value
                  </p>

                  <p className="mt-1 text-lg font-bold text-[#142d4c]">
                    GHS{" "}
                    {formatMoney(
                      selectedCustomer.confirmedValue,
                    )}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs text-slate-500">
                    Pending
                  </p>

                  <p className="mt-1 text-xl font-bold text-amber-600">
                    {selectedCustomer.pendingBookings}
                  </p>
                </div>
              </div>

              <div className="mt-8">
                <h4 className="text-lg font-bold text-[#142d4c]">
                  Booking history
                </h4>

                <div className="mt-4 space-y-4">
                  {selectedCustomer.bookings.map(
                    (booking) => (
                      <div
                        key={booking.id}
                        className="rounded-xl border border-slate-200 p-4"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="font-semibold text-[#142d4c]">
                              {booking.resourceName}
                            </p>

                            <p className="mt-1 text-xs capitalize text-slate-500">
                              {booking.bookingType}
                            </p>
                          </div>

                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${statusClasses(
                              booking.bookingStatus,
                            )}`}
                          >
                            {booking.bookingStatus}
                          </span>
                        </div>

                        <div className="mt-3 text-sm text-slate-600">
                          {formatDate(
                            booking.checkIn,
                          )}{" "}
                          →{" "}
                          {formatDate(
                            booking.checkOut,
                          )}
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-4">
                          <p className="text-xs text-slate-500">
                            {booking.guests} guest
                            {booking.guests === 1
                              ? ""
                              : "s"}
                          </p>

                          <p className="font-semibold text-[#142d4c]">
                            GHS{" "}
                            {formatMoney(
                              booking.totalAmount,
                            )}
                          </p>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

export default AdminCustomers;
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  collection,
  onSnapshot,
} from "firebase/firestore";

import {
  NavLink,
  Outlet,
  useNavigate,
} from "react-router";

import {
  signOut,
} from "firebase/auth";

import {
  auth,
  db,
} from "../../firebase/firebase";

function AdminLayout() {
  const navigate =
    useNavigate();

  const [
    pendingBookings,
    setPendingBookings,
  ] = useState([]);

  const previousPendingIds =
    useRef(new Set());

  const notificationPermissionRequested =
    useRef(false);

  async function handleLogout() {
    try {
      await signOut(auth);

      navigate(
        "/admin/login",
      );
    } catch (error) {
      console.error(
        "Logout error:",
        error,
      );
    }
  }

  /*
   * Request browser notification permission.
   */

  useEffect(() => {
    if (
      notificationPermissionRequested.current
    ) {
      return;
    }

    notificationPermissionRequested.current =
      true;

    if (
      "Notification" in window &&
      Notification.permission ===
        "default"
    ) {
      Notification.requestPermission().catch(
        (error) => {
          console.error(
            "Notification permission error:",
            error,
          );
        },
      );
    }
  }, []);

  /*
   * Listen for pending bookings in real time.
   */

  useEffect(() => {
    const bookingsRef =
      collection(
        db,
        "bookings",
      );

    const unsubscribe =
      onSnapshot(
        bookingsRef,
        (snapshot) => {
          const pending =
            snapshot.docs
              .map(
                (document) => ({
                  id: document.id,
                  ...document.data(),
                }),
              )
              .filter(
                (booking) =>
                  booking.bookingStatus ===
                  "pending",
              );

          setPendingBookings(
            pending,
          );

          /*
           * Detect newly created pending bookings.
           */

          const currentPendingIds =
            new Set(
              pending.map(
                (booking) =>
                  booking.id,
              ),
            );

          const newBookings =
            pending.filter(
              (booking) =>
                !previousPendingIds.current.has(
                  booking.id,
                ),
            );

          /*
           * Show a browser notification for
           * newly detected bookings.
           *
           * We don't show notifications on the
           * very first snapshot, because those
           * bookings may already exist.
           */

          if (
            previousPendingIds.current
              .size > 0 &&
            newBookings.length > 0 &&
            "Notification" in
              window &&
            Notification.permission ===
              "granted"
          ) {
            newBookings.forEach(
              (booking) => {
                const notification =
                  new Notification(
                    "The Palace New — New Booking",
                    {
                      body:
                        `${booking.customerName || "A customer"} submitted a booking for ${booking.resourceName || "a property"}.\n` +
                        `Check-in: ${booking.checkIn || "-"}\n` +
                        `Check-out: ${booking.checkOut || "-"}`,
                      icon:
                        "/favicon.ico",
                      tag:
                        `palace-booking-${booking.id}`,
                    },
                  );

                notification.onclick =
                  () => {
                    window.focus();

                    navigate(
                      "/admin/bookings",
                    );

                    notification.close();
                  };
              },
            );
          }

          previousPendingIds.current =
            currentPendingIds;
        },
        (error) => {
          console.error(
            "Booking notification listener error:",
            error,
          );
        },
      );

    return () => {
      unsubscribe();
    };
  }, [navigate]);

  const links = [
    {
      name: "Dashboard",
      path: "/admin",
      end: true,
    },
    {
      name: "Rooms",
      path: "/admin/rooms",
    },
    {
      name: "Facilities",
      path: "/admin/facilities",
    },
    {
      name: "Bookings",
      path: "/admin/bookings",
    },
    {
      name: "Customers",
      path: "/admin/customers",
    },
    {
      name: "Payments",
      path: "/admin/payments",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100">
      {/* DESKTOP SIDEBAR */}

      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-[#142d4c] text-white lg:block">
        <div className="flex h-full flex-col">
          {/* BRAND */}

          <div className="border-b border-white/10 px-6 py-6">
            <div className="text-2xl font-bold">
              The Palace{" "}
              <span className="text-[#f95959]">
                New
              </span>
            </div>

            <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-400">
              Admin Panel
            </p>
          </div>

          {/* NAVIGATION */}

          <nav className="flex-1 space-y-2 px-4 py-6">
            {links.map(
              (link) => {
                const isBookings =
                  link.path ===
                  "/admin/bookings";

                return (
                  <NavLink
                    key={
                      link.path
                    }
                    to={
                      link.path
                    }
                    end={
                      link.end
                    }
                    className={({
                      isActive,
                    }) =>
                      `flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition ${
                        isActive
                          ? "bg-white text-[#142d4c]"
                          : "text-slate-300 hover:bg-white/10 hover:text-white"
                      }`
                    }
                  >
                    <span>
                      {
                        link.name
                      }
                    </span>

                    {isBookings &&
                      pendingBookings.length >
                        0 && (
                        <span
                          className={`flex min-h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold ${
                            window.location.pathname.startsWith(
                              "/admin/bookings",
                            )
                              ? "bg-[#f95959] text-white"
                              : "bg-[#f95959] text-white"
                          }`}
                        >
                          {pendingBookings.length >
                          99
                            ? "99+"
                            : pendingBookings.length}
                        </span>
                      )}
                  </NavLink>
                );
              },
            )}
          </nav>

          {/* LOGOUT */}

          <div className="border-t border-white/10 p-4">
            <button
              type="button"
              onClick={
                handleLogout
              }
              className="w-full rounded-xl px-4 py-3 text-left text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white"
            >
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN */}

      <div className="lg:pl-64">
        {/* HEADER */}

        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
          <div className="flex items-center justify-between px-5 py-4 md:px-8">
            <div>
              <p className="text-sm text-slate-500">
                Administration
              </p>

              <h1 className="text-xl font-bold text-[#142d4c]">
                The Palace New
              </h1>
            </div>

            <div className="flex items-center gap-3">
              {/* BOOKING ALERT */}

              {pendingBookings.length >
                0 && (
                <NavLink
                  to="/admin/bookings"
                  className="hidden items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 sm:flex"
                >
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#f95959] opacity-75" />

                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#f95959]" />
                  </span>

                  {pendingBookings.length}{" "}
                  {pendingBookings.length ===
                  1
                    ? "New Booking"
                    : "New Bookings"}
                </NavLink>
              )}

              <button
                type="button"
                onClick={
                  handleLogout
                }
                className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-[#142d4c] hover:bg-slate-50"
              >
                Sign Out
              </button>
            </div>
          </div>
        </header>

        {/* MOBILE BOOKING ALERT */}

        {pendingBookings.length >
          0 && (
          <div className="border-b border-red-200 bg-red-50 px-5 py-3 lg:hidden">
            <NavLink
              to="/admin/bookings"
              className="flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3">
                <span className="relative flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#f95959] opacity-75" />

                  <span className="relative inline-flex h-3 w-3 rounded-full bg-[#f95959]" />
                </span>

                <div>
                  <p className="text-sm font-bold text-red-800">
                    New booking request
                  </p>

                  <p className="text-xs text-red-600">
                    {pendingBookings.length}{" "}
                    pending{" "}
                    {pendingBookings.length ===
                    1
                      ? "booking"
                      : "bookings"}{" "}
                    awaiting confirmation.
                  </p>
                </div>
              </div>

              <span className="text-sm font-semibold text-red-700">
                Review →
              </span>
            </NavLink>
          </div>
        )}

        {/* PAGE CONTENT */}

        <main className="p-5 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
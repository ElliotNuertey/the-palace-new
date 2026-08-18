import { Route, Routes } from "react-router";

import Home from "../pages/Home";
import Rooms from "../pages/Rooms";
import RoomDetails from "../pages/RoomDetails";
import Facilities from "../pages/Facilities";
import Booking from "../pages/Booking";
import BookingConfirmation from "../pages/BookingConfirmation";
import RefundRequest from "../pages/RefundRequest";
import Payment from "../pages/Payment";
import PaymentCallback from "../pages/PaymentCallback";
import PaymentReceipt from "../pages/PaymentReceipt";
import About from "../pages/About";
import Contact from "../pages/Contact";

import AdminLogin from "../pages/admin/AdminLogin";
import AdminLayout from "../pages/admin/AdminLayout";
import AdminDashboard from "../pages/admin/AdminDashboard";
import AdminRooms from "../pages/admin/AdminRooms";
import AdminFacilities from "../pages/admin/AdminFacilities";
import AdminBookings from "../pages/admin/AdminBookings";
import AdminCustomers from "../pages/admin/AdminCustomers";
import AdminPayments from "../pages/admin/AdminPayments";
import AdminRefunds from "../pages/admin/AdminRefunds";

import ProtectedAdminRoute from "./ProtectedAdminRoute";

function AppRoutes() {
  return (
    <Routes>
      {/* CUSTOMER WEBSITE */}

      <Route
        path="/"
        element={<Home />}
      />

      <Route
        path="/rooms"
        element={<Rooms />}
      />

      <Route
        path="/rooms/:roomId"
        element={<RoomDetails />}
      />

      <Route
        path="/facilities"
        element={<Facilities />}
      />

      <Route
        path="/booking"
        element={<Booking />}
      />

      <Route
        path="/booking-confirmation"
        element={
          <BookingConfirmation />
        }
      />

      <Route
        path="/refund-request"
        element={<RefundRequest />}
      />

      <Route
        path="/payment"
        element={<Payment />}
      />

      <Route
        path="/payment/callback"
        element={<PaymentCallback />}
      />

      <Route
        path="/payment-receipt"
        element={<PaymentReceipt />}
      />

      <Route
        path="/about"
        element={<About />}
      />

      <Route
        path="/contact"
        element={<Contact />}
      />

      {/* ADMIN LOGIN */}

      <Route
        path="/admin/login"
        element={<AdminLogin />}
      />

      {/* PROTECTED ADMIN */}

      <Route
        path="/admin"
        element={
          <ProtectedAdminRoute>
            <AdminLayout />
          </ProtectedAdminRoute>
        }
      >
        <Route
          index
          element={<AdminDashboard />}
        />

        <Route
          path="rooms"
          element={<AdminRooms />}
        />

        <Route
          path="facilities"
          element={<AdminFacilities />}
        />

        <Route
          path="bookings"
          element={<AdminBookings />}
        />

        <Route
          path="customers"
          element={<AdminCustomers />}
        />

        <Route
          path="payments"
          element={<AdminPayments />}
        />

        <Route
          path="refunds"
          element={<AdminRefunds />}
        />
      </Route>

      {/* 404 */}

      <Route
        path="*"
        element={
          <div className="flex min-h-[70vh] items-center justify-center px-5">
            <div className="text-center">
              <h1 className="text-5xl font-bold text-[#142d4c]">
                404
              </h1>

              <p className="mt-3 text-slate-600">
                The page you requested could not be found.
              </p>

              <a
                href="/"
                className="mt-6 inline-flex rounded-full bg-[#142d4c] px-6 py-3 font-semibold text-white transition hover:bg-[#f95959]"
              >
                Go Home
              </a>
            </div>
          </div>
        }
      />
    </Routes>
  );
}

export default AppRoutes;
import {
  useEffect,
  useState,
} from "react";

import {
  Navigate,
} from "react-router";

import {
  onAuthStateChanged,
} from "firebase/auth";

import {
  auth,
} from "../firebase/firebase";

function ProtectedAdminRoute({
  children,
}) {
  const [loading, setLoading] =
    useState(true);

  const [isAdmin, setIsAdmin] =
    useState(false);

  useEffect(() => {
    const unsubscribe =
      onAuthStateChanged(
        auth,
        async (user) => {
          if (!user) {
            setIsAdmin(false);
            setLoading(false);
            return;
          }

          try {
            /*
             * Force-refresh the token so we get
             * the latest custom claims.
             */

            const tokenResult =
              await user.getIdTokenResult(
                true,
              );

            const adminAccess =
              tokenResult.claims.role ===
                "admin" ||
              tokenResult.claims.admin ===
                true;

            setIsAdmin(
              adminAccess,
            );
          } catch (error) {
            console.error(
              "Admin authorization error:",
              error,
            );

            setIsAdmin(false);
          } finally {
            setLoading(false);
          }
        },
      );

    return () => {
      unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-[#142d4c]" />

          <p className="mt-4 text-sm text-slate-600">
            Checking administrator access...
          </p>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <Navigate
        to="/admin/login"
        replace
      />
    );
  }

  return children;
}

export default ProtectedAdminRoute;
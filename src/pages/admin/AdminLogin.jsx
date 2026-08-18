import { useState } from "react";

import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import {
  useNavigate,
} from "react-router";

import {
  auth,
} from "../../firebase/firebase";

function AdminLogin() {
  const navigate =
    useNavigate();

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  const [
    resettingPassword,
    setResettingPassword,
  ] = useState(false);

  const [error, setError] =
    useState("");

  const [
    success,
    setSuccess,
  ] = useState("");

  async function handleSubmit(
    event,
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError(
        "Please enter your email.",
      );

      return;
    }

    if (!password) {
      setError(
        "Please enter your password.",
      );

      return;
    }

    try {
      setLoading(true);

      const userCredential =
        await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );

      const user =
        userCredential.user;

      /*
       * Force-refresh the token so the latest
       * administrator custom claims are used.
       */

      const tokenResult =
        await user.getIdTokenResult(
          true,
        );

      const isAdmin =
        tokenResult.claims.role ===
          "admin" ||
        tokenResult.claims.admin ===
          true;

      /*
       * Prevent non-admin users from
       * entering the admin dashboard.
       */

      if (!isAdmin) {
        await signOut(auth);

        setError(
          "Your account does not have administrator access.",
        );

        return;
      }

      navigate("/admin");
    } catch (err) {
      console.error(
        "Admin login error:",
        err,
      );

      switch (err.code) {
        case "auth/user-not-found":
          setError(
            "No account was found with that email.",
          );
          break;

        case "auth/wrong-password":
        case "auth/invalid-credential":
          setError(
            "The email or password is incorrect.",
          );
          break;

        case "auth/invalid-email":
          setError(
            "Please enter a valid email address.",
          );
          break;

        case "auth/too-many-requests":
          setError(
            "Too many failed login attempts. Please wait a little while and try again.",
          );
          break;

        default:
          setError(
            err.message ||
              "Unable to sign in.",
          );
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setError("");
    setSuccess("");

    const trimmedEmail =
      email.trim();

    if (!trimmedEmail) {
      setError(
        "Enter your admin email address first, then click Forgot Password.",
      );

      return;
    }

    try {
      setResettingPassword(
        true,
      );

      await sendPasswordResetEmail(
        auth,
        trimmedEmail,
      );

      setSuccess(
        "Password reset email sent. Check your inbox and follow the instructions.",
      );
    } catch (err) {
      console.error(
        "Password reset error:",
        err,
      );

      switch (err.code) {
        case "auth/user-not-found":
          setError(
            "No account was found with that email address.",
          );
          break;

        case "auth/invalid-email":
          setError(
            "Please enter a valid email address.",
          );
          break;

        case "auth/too-many-requests":
          setError(
            "Too many password-reset requests. Please wait a little while and try again.",
          );
          break;

        default:
          setError(
            err.message ||
              "Unable to send the password reset email.",
          );
      }
    } finally {
      setResettingPassword(
        false,
      );
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-5 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-3xl bg-white p-8 shadow-xl md:p-10">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#f95959]">
              The Palace New
            </p>

            <h1 className="mt-3 text-3xl font-bold text-[#142d4c]">
              Admin Login
            </h1>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              Sign in to manage bookings,
              rooms, facilities and
              payments.
            </p>
          </div>

          {error && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-6 text-green-700">
              {success}
            </div>
          )}

          <form
            onSubmit={
              handleSubmit
            }
            className="mt-7 space-y-5"
          >
            <div>
              <label className="text-sm font-semibold text-slate-700">
                Email
              </label>

              <input
                type="email"
                value={email}
                onChange={(
                  event,
                ) =>
                  setEmail(
                    event.target
                      .value,
                  )
                }
                placeholder="nuerteyelliot@gmail.com"
                autoComplete="email"
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none transition focus:border-[#142d4c] focus:ring-2 focus:ring-[#142d4c]/10"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-3">
                <label className="text-sm font-semibold text-slate-700">
                  Password
                </label>

                <button
                  type="button"
                  onClick={
                    handleForgotPassword
                  }
                  disabled={
                    resettingPassword ||
                    loading
                  }
                  className="text-sm font-semibold text-[#f95959] hover:text-[#142d4c] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {resettingPassword
                    ? "Sending..."
                    : "Forgot Password?"}
                </button>
              </div>

              <input
                type="password"
                value={password}
                onChange={(
                  event,
                ) =>
                  setPassword(
                    event.target
                      .value,
                  )
                }
                placeholder="Enter your password"
                autoComplete="current-password"
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800 outline-none transition focus:border-[#142d4c] focus:ring-2 focus:ring-[#142d4c]/10"
              />
            </div>

            <button
              type="submit"
              disabled={
                loading ||
                resettingPassword
              }
              className="w-full rounded-full bg-[#142d4c] px-6 py-4 font-semibold text-white transition hover:bg-[#f95959] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "Checking access..."
                : "Sign In"}
            </button>
          </form>

          <div className="mt-7 text-center">
            <a
              href="/"
              className="text-sm font-semibold text-[#f95959] hover:text-[#142d4c]"
            >
              ← Back to website
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}

export default AdminLogin;
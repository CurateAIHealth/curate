
"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { Eye, EyeOff } from "lucide-react";
import Logo from "@/Components/Logo/page";
import axios from "axios";
import { useRouter } from "next/navigation";

const getStrengthColor = (score: number) => {
  switch (score) {
    case 0:
    case 1:
      return "bg-red-500 w-1/4";
    case 2:
      return "bg-yellow-400 w-1/2";
    case 3:
      return "bg-blue-500 w-3/4";
    case 4:
      return "bg-green-500 w-full";
    default:
      return "bg-gray-200 w-0";
  }
};

export default function PasswordResetForm() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [token, setToken] = useState("");
  const [tokenChecking, setTokenChecking] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);

  // Verify reset token
  useEffect(() => {
    let cancelled = false;

    const verifyToken = async () => {
      const params = new URLSearchParams(window.location.search);
      const resetToken = params.get("token") || "";

      if (!resetToken) {
        setError("Invalid or missing reset link.");
        setTokenChecking(false);
        return;
      }

      setToken(resetToken);

      try {
        const response = await axios.post(
          "/api/auth/verify-reset-token",
          { token: resetToken }
        );

        console.log("TOKEN VERIFICATION:", response.data);

        if (cancelled) return;

        if (response.data?.success === true) {
          setTokenValid(true);
          setError("");
        } else {
          setTokenValid(false);
          setError(
            response.data?.message ||
              "This reset link is invalid or expired."
          );
        }
      } catch (err: any) {
        if (cancelled) return;

        console.error("TOKEN VERIFICATION ERROR:", err);

        setTokenValid(false);
        setError(
          err?.response?.data?.message ||
            "This reset link is invalid or expired."
        );
      } finally {
        if (!cancelled) {
          setTokenChecking(false);
        }
      }
    };

    verifyToken();

    return () => {
      cancelled = true;
    };
  }, []);

  // Password strength
  const validateStrength = useCallback((value: string) => {
    let score = 0;

    if (value.length >= 8) score++;
    if (/[A-Z]/.test(value)) score++;
    if (/\d/.test(value)) score++;
    if (/[^A-Za-z0-9]/.test(value)) score++;

    return score;
  }, []);

  const strength = useMemo(
    () => validateStrength(password),
    [password, validateStrength]
  );

  // Update password
  const handleUpdatePassword = async () => {
    setError("");
    setSuccess("");

    if (!tokenValid || !token) {
      setError("Invalid or expired reset link.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (strength < 3) {
      setError("Password is too weak.");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(
        "/api/auth/reset-password",
        {
          token,
          password,
          confirmPassword,
        }
      );

      if (response.data?.success === true) {
        setSuccess(
          "Password updated successfully. Redirecting to Sign-in..."
        );

        // Do not set tokenValid(false) here.
        // Keep the success message visible until redirect.
        setPasswordUpdated(true);

        setTimeout(() => {
          router.replace("/sign-in");
        }, 2000);
      } else {
        setError(
          response.data?.message || "Unable to update password."
        );
      }
    } catch (err: any) {
      console.error("PASSWORD UPDATE ERROR:", err);

      setError(
        err?.response?.data?.message ||
          "Unable to update password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 to-teal-100 px-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md text-center">
        <Logo />

        <h2 className="text-2xl font-semibold mb-6">
          Update <span className="text-pink-500">Your</span>{" "}
          <span className="text-teal-600">Password</span>
        </h2>

        {tokenChecking ? (
          <p className="text-gray-600">
            Verifying reset link...
          </p>
        ) : !tokenValid ? (
          <div>
            <p className="text-red-500 text-sm mb-4">
              {error || "This reset link is invalid or expired."}
            </p>

            <button
              type="button"
              onClick={() => router.replace("/forgot-password")}
              className="text-teal-700 underline"
            >
              Request a new reset link
            </button>
          </div>
        ) : passwordUpdated ? (
          <p className="text-green-600 text-sm mb-4">
            {success}
          </p>
        ) : (
          <>
            <div className="relative mb-4">
              <input
                type={showPass ? "text" : "password"}
                className="w-full px-4 py-2 border border-teal-500 rounded-md focus:outline-none"
                placeholder="Enter New Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
              />

              <button
                type="button"
                className="absolute right-3 top-2.5 text-gray-500"
                onClick={() => setShowPass((prev) => !prev)}
              >
                {showPass ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>

              <div className="mt-2 h-1 bg-gray-200 rounded overflow-hidden">
                <div
                  className={`h-1 ${getStrengthColor(strength)} transition-all duration-300`}
                />
              </div>
            </div>

            <div className="relative mb-6">
              <input
                type={showConfirm ? "text" : "password"}
                className="w-full px-4 py-2 border border-teal-500 rounded-md focus:outline-none"
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />

              <button
                type="button"
                className="absolute right-3 top-2.5 text-gray-500"
                onClick={() => setShowConfirm((prev) => !prev)}
              >
                {showConfirm ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            {error && (
              <p className="text-red-500 text-sm mb-2">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleUpdatePassword}
              disabled={
                loading ||
                !password ||
                !confirmPassword ||
                password !== confirmPassword ||
                strength < 3
              }
              className="w-full py-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 transition-all disabled:opacity-60"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

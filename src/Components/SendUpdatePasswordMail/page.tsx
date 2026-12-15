
"use client";

import Logo from "@/Components/Logo/page";
import axios from "axios";
import { useState } from "react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const response = await axios.post(
        "/api/auth/forgot-password",
        { email: email.trim().toLowerCase() }
      );

      setMessage(response.data.message);
    } catch (error: any) {
      setMessage(
        error?.response?.data?.message ||
          "Unable to send email. Please try again later."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-white to-green-100 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        <Logo />

        <form onSubmit={handleSubmit} className="space-y-4 mt-6">
          <input
            type="email"
            required
            placeholder="Enter Your Registered Staff Email"
            className="w-full px-4 py-3 border border-teal-500 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-300"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <button
            type="submit"
            disabled={loading || !email.trim()}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 rounded-md shadow-md disabled:opacity-60"
          >
            {loading ? "Sending email..." : "Send Email"}
          </button>

          {message && (
            <p className="text-center text-sm text-gray-700">
              {message}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}


import type { NextApiRequest, NextApiResponse } from "next";
import { randomBytes, createHash } from "crypto";
import clientPromise from "@/Lib/db";

const DB_NAME = "CurateInformation";
const RESET_EXPIRY_MINUTES = 15;

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ success: false, message: "Method not allowed" });
  }

  try {
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const staff = await db.collection("StaffInformation").findOne(
      { emailSearch: email },
      {
        projection: {
          employeeId: 1,
          email: 1,
          status: 1,
        },
      }
    );
console.log("STAFF_FORGOT_PASSWORD: Staff found:", staff);
    // Always return the same response to avoid exposing registered emails.
    const genericMessage =
      "If an active staff account exists with this email, a reset link will be sent.";

if (!staff) {
  return res.status(200).json({
    success: true,
    message:
      "If an account exists with this email, password reset instructions will be sent.",
  });
}

// Check staff account status
if (staff.status === "Frozen") {
  return res.status(403).json({
    success: false,
    message:
      "Your staff account is currently frozen. Please contact the Curate administration team to reactivate your account before resetting your password.",
  });
}

if (staff.status !== "Active") {
  return res.status(403).json({
    success: false,
    message:
      "Your staff account is currently inactive. Please contact the Curate administration team for assistance.",
  });
}

    const rawToken = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const now = new Date();
    const expiresAt = new Date(
      now.getTime() + RESET_EXPIRY_MINUTES * 60 * 1000
    );

    await db.collection("PasswordResetTokens").insertOne({
      tokenHash,
      employeeId: staff.employeeId,
      expiresAt,
      usedAt: null,
      createdAt: now,
    });

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

    if (!baseUrl) {
      throw new Error("NEXT_PUBLIC_BASE_URL is not configured");
    }

    const resetUrl =
      `${baseUrl.replace(/\/$/, "")}/UpdatePassword?token=${rawToken}`;

    const html = `
      <div style="max-width:400px;width:100%;background:#fff;border-radius:16px;
        padding:32px;text-align:center;font-family:Arial,sans-serif;margin:auto;">
        <img
          src="${baseUrl.replace(/\/$/, "")}/Icons/Curate-logo.png"
          alt="Curate Digital AI Health"
          width="150"
        />
        <h2 style="font-size:22px;color:#1f2937;margin:20px 0;">
          Update <span style="color:#ec4899;">Curate</span>
          <span style="color:#0d9488;">Digital AI</span> Password
        </h2>
        <p>We received a request to reset your password.</p>
        <a href="${resetUrl}"
          style="display:inline-block;padding:12px 24px;background:#0d9488;
          color:#fff;font-weight:600;border-radius:8px;text-decoration:none;">
          Update Password
        </a>
        <p style="font-size:12px;color:#666;margin-top:20px;">
          This link expires in 15 minutes. If you did not request this,
          you can ignore this email.
        </p>
      </div>
    `;

    // Reuse your existing email endpoint.
    const mailResponse = await fetch(`${baseUrl.replace(/\/$/, "")}/api/MailSend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to: staff.email,
        subject: "Update Password with Curate Digital AI Health",
        html,
      }),
    });
console.log("Mail send response:", mailResponse);
    if (!mailResponse.ok) {
      await db.collection("PasswordResetTokens").deleteOne({ tokenHash });

      throw new Error("Unable to send password reset email");
    }

    return res.status(200).json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    console.error("STAFF_FORGOT_PASSWORD_ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process your request. Please try again later.",
    });
  }
}

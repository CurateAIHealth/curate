
import type { NextApiRequest, NextApiResponse } from "next";
import { createHash } from "crypto";
import bcrypt from "bcryptjs";
import clientPromise from "@/Lib/db";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    const { token, password, confirmPassword } = req.body || {};

    if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset link.",
      });
    }

    if (
      typeof password !== "string" ||
      typeof confirmPassword !== "string" ||
      password !== confirmPassword
    ) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match.",
      });
    }

    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    ) {
      return res.status(400).json({
        success: false,
        message: "Password does not meet the required strength.",
      });
    }

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const client = await clientPromise;
    const db = client.db("CurateInformation");

    const passwordHash = await bcrypt.hash(password, 12);
    const now = new Date();

    const session = client.startSession();

    try {
      await session.withTransaction(async () => {
        const resetRecord = await db
          .collection("PasswordResetTokens")
          .findOne(
            {
              tokenHash,
              usedAt: null,
              expiresAt: { $gt: now },
            },
            { session }
          );

        if (!resetRecord) {
          throw new Error("INVALID_RESET_TOKEN");
        }

        const staffUpdate = await db
          .collection("StaffInformation")
          .updateOne(
            {
              employeeId: resetRecord.employeeId,
              status: "Active",
            },
            {
              $set: {
                passwordHash,
                updatedAt: now,
              },
            },
            { session }
          );

        if (staffUpdate.matchedCount !== 1) {
          throw new Error("STAFF_NOT_FOUND_OR_INACTIVE");
        }

        const tokenUpdate = await db
          .collection("PasswordResetTokens")
          .updateOne(
            {
              _id: resetRecord._id,
              usedAt: null,
              expiresAt: { $gt: now },
            },
            {
              $set: { usedAt: now },
            },
            { session }
          );

        if (tokenUpdate.modifiedCount !== 1) {
          throw new Error("INVALID_RESET_TOKEN");
        }

        await db.collection("AuthSessions").deleteMany(
          {
            userId: resetRecord.employeeId,
            accountType: "staff",
          },
          { session }
        );
      });
    } finally {
      await session.endSession();
    }

    return res.status(200).json({
      success: true,
      message: "Password updated successfully. Please sign in again.",
    });
  } catch (error: any) {
    if (
      error?.message === "INVALID_RESET_TOKEN" ||
      error?.message === "STAFF_NOT_FOUND_OR_INACTIVE"
    ) {
      return res.status(400).json({
        success: false,
        message:
          error.message === "INVALID_RESET_TOKEN"
            ? "This reset link is invalid, expired, or already used."
            : "This staff account is not active.",
      });
    }

    console.error("STAFF_RESET_PASSWORD_ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update password. Please try again.",
    });
  }
}

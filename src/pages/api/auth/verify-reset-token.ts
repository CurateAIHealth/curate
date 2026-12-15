
import type { NextApiRequest, NextApiResponse } from "next";
import { createHash } from "crypto";
import clientPromise from "@/Lib/db";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ success: false });
  }

  try {
    const { token } = req.body || {};

    if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset link.",
      });
    }

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const db = (await clientPromise).db("CurateInformation");

    const resetRecord = await db.collection("PasswordResetTokens").findOne({
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!resetRecord) {
      return res.status(400).json({
        success: false,
        message: "This reset link is invalid, expired, or already used.",
      });
    }

    const staff = await db.collection("StaffInformation").findOne({
      employeeId: resetRecord.employeeId,
      status: "Active",
    });

    if (!staff) {
      return res.status(400).json({
        success: false,
        message: "This staff account is not active.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Reset link verified.",
    });
  } catch (error) {
    console.error("VERIFY_RESET_TOKEN_ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify reset link.",
    });
  }
}

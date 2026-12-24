

import clientPromise from "@/Lib/db";
import type { NextApiRequest, NextApiResponse } from "next";

interface ReferralSource {
  _id?: string;
  name: string;
  nameLower: string;
  createdAt: Date;
  updatedAt: Date;
}

const normalizeName = (value: string) =>
  value.trim().replace(/\s+/g, " ");

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");
    const collection = db.collection<ReferralSource>("SourceofRefereal");

    // GET: Fetch all referral source names
    if (req.method === "GET") {
      const sources = await collection
        .find({})
        .sort({ name: 1 })
        .toArray();

      return res.status(200).json({
        success: true,
        data: sources.map((item) => item.name),
      });
    }

    // POST: Add a new referral source
    if (req.method === "POST") {
      const name = normalizeName(
        typeof req.body?.name === "string" ? req.body.name : ""
      );

      if (!name) {
        return res.status(400).json({
          success: false,
          message: "Referral source name is required.",
        });
      }

      if (name.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Referral source name cannot exceed 100 characters.",
        });
      }

      const nameLower = name.toLowerCase();

      // Prevent duplicate names (case-insensitive)
      const existing = await collection.findOne({
        $or: [
          { nameLower },
          { name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } },
        ],
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          message: "This referral source already exists.",
          data: existing.name,
        });
      }

      const now = new Date();

      const newSource: ReferralSource = {
        name,
        nameLower,
        createdAt: now,
        updatedAt: now,
      };

      await collection.insertOne(newSource);

      return res.status(201).json({
        success: true,
        message: "Referral source added successfully.",
        data: name,
      });
    }

    res.setHeader("Allow", ["GET", "POST"]);

    return res.status(405).json({
      success: false,
      message: `Method ${req.method} not allowed.`,
    });

  } catch (error) {
    console.error("Source of Referral API Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
}

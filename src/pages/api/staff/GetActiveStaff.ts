
import type { NextApiRequest, NextApiResponse } from "next";
import clientPromise from "@/Lib/db";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    console.log("[Active Staff] API started");

    console.time("[Active Staff] Mongo Connection");

    const cluster = await clientPromise;

    console.timeEnd("[Active Staff] Mongo Connection");

    const db = cluster.db("CurateInformation");
    const collection = db.collection("StaffInformation");

    console.time("[Active Staff] Query");

    const staff = await collection
      .find(
        { status: "Active" },
        {
          projection: {
            _id: 0,
            employeeId: 1,
            name: 1,
            email: 1,
            department: 1,
            designation: 1,
          },
        }
      )
      .sort({ name: 1 })
      .maxTimeMS(10000)
      .toArray();

    console.timeEnd("[Active Staff] Query");

    console.log("[Active Staff] Total:", staff.length);

    return res.status(200).json({
      success: true,
      data: staff,
    });

  } catch (error: any) {
    console.error("[Active Staff] API Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to fetch active staff.",
    });
  }
}

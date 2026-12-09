
import clientPromise from "@/Lib/db";
import type { NextApiRequest, NextApiResponse } from "next";


const DB_NAME = "CurateInformation";
const COLLECTION_NAME = "StaffInformation";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);

    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const staffCollection = db.collection(COLLECTION_NAME);

    const [statistics] = await staffCollection
      .aggregate([
        {
          $group: {
            _id: null,

            totalEmployees: { $sum: 1 },

            activeEmployees: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "Active"] },
                  1,
                  0,
                ],
              },
            },

            frozenEmployees: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "Frozen"] },
                  1,
                  0,
                ],
              },
            },

            testEmployees: {
              $sum: {
                $cond: [
                  { $eq: ["$isTestData", true] },
                  1,
                  0,
                ],
              },
            },

            realEmployees: {
              $sum: {
                $cond: [
                  { $ne: ["$isTestData", true] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ])
      .toArray();

    const stateCounts = await staffCollection
      .aggregate([
        {
          $match: {
            state: { $type: "string", $ne: "" },
          },
        },
        {
          $group: {
            _id: "$state",
            count: { $sum: 1 },
          },
        },
        {
          $sort: { count: -1, _id: 1 },
        },
      ])
      .toArray();

    const departmentCounts = await staffCollection
      .aggregate([
        {
          $match: {
            department: { $type: "string", $ne: "" },
          },
        },
        {
          $group: {
            _id: "$department",
            count: { $sum: 1 },
          },
        },
        {
          $sort: { count: -1, _id: 1 },
        },
      ])
      .toArray();

    const result = {
      totalEmployees: statistics?.totalEmployees ?? 0,
      activeEmployees: statistics?.activeEmployees ?? 0,
      frozenEmployees: statistics?.frozenEmployees ?? 0,
      testEmployees: statistics?.testEmployees ?? 0,
      realEmployees: statistics?.realEmployees ?? 0,

      stateCounts: stateCounts.map((item) => ({
        state: item._id,
        count: item.count,
      })),

      departmentCounts: departmentCounts.map((item) => ({
        department: item._id,
        count: item.count,
      })),
    };

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("STAFF_STATS_ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch staff statistics",
    });
  }
}

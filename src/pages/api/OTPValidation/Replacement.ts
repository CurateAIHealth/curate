
import clientPromise from "@/Lib/db";
import type { NextApiRequest, NextApiResponse } from "next";

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  res.setHeader(
    "Cache-Control",
    "no-store, no-cache, must-revalidate"
  );

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");

    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    const {
      state = "All States",
      search = "",
      status = "All Statuses",
      month = "All Months",
      year = "All Years",
    } = req.query;

    if (
      typeof state !== "string" ||
      typeof search !== "string" ||
      typeof status !== "string" ||
      typeof month !== "string" ||
      typeof year !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid filter parameters",
      });
    }

    if (
      (month !== "All Months" &&
        !/^(0[1-9]|1[0-2])$/.test(month)) ||
      (year !== "All Years" &&
        !/^\d{4}$/.test(year))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid month or year",
      });
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const replacementCollection = db.collection("Replacement");

    // Build MongoDB filters
    const filter: Record<string, any> = {};

    if (state !== "All States") {
      filter.ServiceState = state;
    }

    if (status !== "All Statuses") {
      filter.Status = status;
    }

    // Month and Year filter
    if (month !== "All Months" && year !== "All Years") {
      filter.Month = `${year}-${month}`;
    } else if (year !== "All Years") {
      filter.Month = { $regex: `^${year}-` };
    } else if (month !== "All Months") {
      filter.Month = { $regex: `-${month}$` };
    }

    // Search filter
    const searchValue = search.trim();

    if (searchValue) {
      const regex = new RegExp(
        escapeRegex(searchValue),
        "i"
      );

      filter.$or = [
        { ClientName: regex },
        { patientName: regex },
        { HCAName: regex },
        { NewHCAName: regex },
        { ClientId: regex },
        { HCAId: regex },
        { patientPhone: regex },
        { ClientContact: regex },
        { HCAContact: regex },
        { NewHCAContact: regex },
      ];
    }

    const records = await replacementCollection.aggregate([
      // Apply existing filters
      {
        $match: filter,
      },

      // Lookup Client Team from Registration
      {
        $lookup: {
          from: "Registration",
          let: {
            clientId: "$ClientId",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    {
                      $eq: ["$userId", "$$clientId"],
                    },
                    {
                      $eq: ["$userType", "patient"],
                    },
                  ],
                },
              },
            },
            {
              $project: {
                _id: 0,
                Team: 1,
              },
            },
            {
              $limit: 1,
            },
          ],
          as: "ClientRegistration",
        },
      },

      // Add Team directly to response
      {
        $addFields: {
          Team: {
            $ifNull: [
              {
                $arrayElemAt: [
                  "$ClientRegistration.Team",
                  0,
                ],
              },
              "Not Entered",
            ],
          },
        },
      },

      // Remove temporary lookup array
      {
        $project: {
          ClientRegistration: 0,
        },
      },

      // Fetch replacement reason
      {
        $lookup: {
          from: "TerminationandReplacementReasons",
          let: {
            existingHCP: "$HCAId",
            availableHCP: "$NewHCAId",
            replacementDate: "$ReplacementDate",
            replacementTime: "$ReplacementTime",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    {
                      $eq: ["$ExistingHCP", "$$existingHCP"],
                    },
                    {
                      $eq: ["$AvailableHCP", "$$availableHCP"],
                    },
                    {
                      $eq: [
                        "$ReplacementDate",
                        "$$replacementDate",
                      ],
                    },
                    {
                      $eq: [
                        "$ReplacementTime",
                        "$$replacementTime",
                      ],
                    },
                  ],
                },
              },
            },
            {
              $project: {
                _id: 1,
                Reason: 1,
                EnterdReason: 1,
              },
            },
          ],
          as: "ReasonDetails",
        },
      },

      // Convert reason array to object
      {
        $addFields: {
          ReplacementReason: {
            $arrayElemAt: ["$ReasonDetails", 0],
          },
        },
      },

      {
        $project: {
          ReasonDetails: 0,
        },
      },

      // Sort and limit
      {
        $sort: {
          ReplacedAt: -1,
          UpdatedAt: -1,
        },
      },

      {
        $limit: 1000,
      },
    ]).toArray();

    const safeRecords = records.map((record) => ({
      ...record,
      _id: record._id.toString(),

      ReplacedAt: record.ReplacedAt
        ? new Date(record.ReplacedAt).toISOString()
        : null,

      UpdatedAt: record.UpdatedAt
        ? new Date(record.UpdatedAt).toISOString()
        : null,
    }));

    return res.status(200).json({
      success: true,
      count: safeRecords.length,
      data: safeRecords,
      filters: {
        state,
        search,
        status,
        month,
        year,
      },
      fetchedAt: new Date().toISOString(),
    });

  } catch (error) {
    console.error("Replacement API Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch replacement records",
    });
  }
}

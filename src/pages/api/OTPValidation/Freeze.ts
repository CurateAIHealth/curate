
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
    res.setHeader("Allow", ["GET"]);

    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    const state = String(req.query.state ?? "All States");
    const search = String(req.query.search ?? "").trim();
    const status = String(req.query.status ?? "All Statuses");
    const month = String(req.query.month ?? "All Months");
    const year = String(req.query.year ?? "All Years");

    const filter: Record<string, any> = {
      Status: "Freeze",
    };

    // STATE FILTER
    if (state !== "All States") {
      filter.ServiceState = state;
    }

    // MONTH & YEAR FILTER
    if (month !== "All Months" && year !== "All Years") {
      filter.Month = `${year}-${month}`;
    } else if (month !== "All Months") {
      filter.Month = {
        $regex: `-${escapeRegex(month)}$`,
      };
    } else if (year !== "All Years") {
      filter.Month = {
        $regex: `^${escapeRegex(year)}-`,
      };
    }

    // OTP STATUS FILTER
    if (status === "Verified") {
      filter["FreezeInformation.OTPVerification.CLIENT.verified"] = true;
      filter["FreezeInformation.OTPVerification.HCA.verified"] = true;
    } else if (status === "Pending") {
      filter.$or = [
        {
          "FreezeInformation.OTPVerification.CLIENT.verified": {
            $ne: true,
          },
        },
        {
          "FreezeInformation.OTPVerification.HCA.verified": {
            $ne: true,
          },
        },
      ];
    }

    // SEARCH FILTER
    if (search) {
      const searchRegex = {
        $regex: escapeRegex(search),
        $options: "i",
      };

      const searchConditions = [
        { ClientName: searchRegex },
        { patientName: searchRegex },
        { HCAName: searchRegex },
        { ClientContact: searchRegex },
        { patientPhone: searchRegex },
        { HCAContact: searchRegex },
        { ClientId: searchRegex },
        { HCAId: searchRegex },
        { ServiceState: searchRegex },
        { Month: searchRegex },

        { "FreezeInformation.Reason": searchRegex },
        { "FreezeInformation.OtherReason": searchRegex },
        { "FreezeInformation.AdditionalNotes": searchRegex },
        { "FreezeInformation.UpdatedCareTakerStatus": searchRegex },
        { "FreezeInformation.CheckRequestedByClient": searchRegex },
        { "FreezeInformation.ClientConcern": searchRegex },
        { "FreezeInformation.ClientConcernNote": searchRegex },
        { "FreezeInformation.FreezeStartDate": searchRegex },
        { "FreezeInformation.FreezeStartTime": searchRegex },
        { "FreezeInformation.FreezeEndDate": searchRegex },
        { "FreezeInformation.FreezeEndTime": searchRegex },

        { "FreezeInformation.GoingToTakeService": searchRegex },
        { "FreezeInformation.ModeOfLeaving": searchRegex },
        { "FreezeInformation.BagChecked": searchRegex },
      ];

      filter.$and = [
        {
          $or: searchConditions,
        },
      ];
    }

    // DATABASE CONNECTION
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const collection = db.collection("Deployment");

    // FETCH FREEZE RECORDS + REGISTRATION TEAM
    const data = await collection
      .aggregate([
        {
          $match: filter,
        },

        {
          $lookup: {
            from: "Registration",
            let: {
              deploymentClientId: "$ClientId",
            },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      {
                        $eq: [
                          "$userId",
                          "$$deploymentClientId",
                        ],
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
            as: "RegistrationInfo",
          },
        },

        // ADD TEAM FIELD
        {
          $addFields: {
            Team: {
              $convert: {
                input: {
                  $arrayElemAt: [
                    "$RegistrationInfo.Team",
                    0,
                  ],
                },
                to: "double",
                onError: null,
                onNull: null,
              },
            },
          },
        },

        {
          $project: {
            RegistrationInfo: 0,
          },
        },

        {
          $sort: {
            "FreezeInformation.UpdatedAt": -1,
            UpdatedAt: -1,
            _id: -1,
          },
        },

        {
          $limit: 1000,
        },
      ])
      .toArray();

    return res.status(200).json({
      success: true,
      count: data.length,

      data: data.map((item: any) => ({
        ...item,
        _id: item._id?.toString(),

        Team: item.Team ?? null,

        FreezeInformation: item.FreezeInformation || {},

        OTPVerification:
          item.FreezeInformation?.OTPVerification || {},
      })),
    });

  } catch (error: any) {
    console.error("========== FREEZE OTP API ERROR ==========");
    console.error("Message:", error?.message);
    console.error("Stack:", error?.stack);
    console.error("==========================================");

    return res.status(500).json({
      success: false,
      message: error?.message || "Unable to fetch Freeze records",
    });
  }
}

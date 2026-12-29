
import clientPromise from "@/Lib/db";
import type { NextApiRequest, NextApiResponse } from "next";

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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
    const state = String(req.query.state ?? "All States");
    const search = String(req.query.search ?? "").trim();
    const status = String(req.query.status ?? "All Statuses");
    const month = String(req.query.month ?? "All Months");
    const year = String(req.query.year ?? "All Years");

    const filter: Record<string, any> = {};

    // STATE FILTER
    if (state && state !== "All States") {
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

    // STATUS FILTER
    if (status && status !== "All Statuses") {
      filter.PaymentVerificationStatus = status;
    }

    // SEARCH FILTER
    if (search) {
      const searchRegex = {
        $regex: escapeRegex(search),
        $options: "i",
      };

      filter.$or = [
        { ClientName: searchRegex },
        { PatientName: searchRegex },
        { HCAName: searchRegex },
        { ClientContact: searchRegex },
        { HCAContact: searchRegex },
        { ClientId: searchRegex },
        { HCAid: searchRegex },
        { TerminationReason: searchRegex },
        { RefundStatus: searchRegex },
        { BagCheckDone: searchRegex },
        { HCAAvailabilityAfterTermination: searchRegex },
        { TerminationMode: searchRegex },
        { Feedback: searchRegex },

        { "OTPValidations.CLIENT.value": searchRegex },
        { "OTPValidations.HCA.value": searchRegex },
        { "OTPValidations.RefundStatus": searchRegex },
        { "OTPValidations.BagCheckDone": searchRegex },
        { "OTPValidations.HCAAvailabilityAfterTermination": searchRegex },
        { "OTPValidations.TerminationMode": searchRegex },
        { "OTPValidations.TerminationReason": searchRegex },
        { "OTPValidations.Feedback": searchRegex },
      ];
    }

    // DATABASE CONNECTION
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const collection = db.collection("Termination");

    // AGGREGATION PIPELINE
    const data = await collection.aggregate([

      // 1. EXISTING FILTERS
      {
        $match: filter,
      },

      // 2. LOOKUP TERMINATION REASONS
      {
        $lookup: {
          from: "TerminationandReplacementReasons",

          let: {
            hcaId: "$HCAid",
            clientId: "$ClientId",
          },

          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    // Stored HCA_id = Termination ClientId
                    {
                      $eq: ["$HCA_id", "$$clientId"],
                    },

                    // Stored Client_Id = Termination HCAid
                    {
                      $eq: ["$Client_Id", "$$hcaId"],
                    },
                  ],
                },
              },
            },

            {
              $project: {
                _id: 0,
                Reason: 1,
                EnterdReason: 1,
                ReplacementDate: 1,
                ReplacementTime: 1,
              },
            },
          ],

          as: "ReasonDetails",
        },
      },

      // 3. ATTACH REASON DETAILS
      {
        $addFields: {
          TerminationReasonDetails: {
            $arrayElemAt: ["$ReasonDetails", 0],
          },
        },
      },

      // 4. REMOVE TEMPORARY LOOKUP ARRAY
      {
        $project: {
          ReasonDetails: 0,
        },
      },

      // 5. SORT LATEST RECORDS
      {
        $sort: {
          UpdatedAt: -1,
          _id: -1,
        },
      },

      // 6. LIMIT RECORDS
      {
        $limit: 1000,
      },

    ]).toArray();

    return res.status(200).json({
      success: true,
      count: data.length,

      data: data.map((item: any) => ({
        ...item,
        _id: item._id?.toString(),
      })),
    });

  } catch (error: any) {
    console.error("========== TERMINATION API ERROR ==========");
    console.error("Message:", error?.message);
    console.error("Stack:", error?.stack);
    console.error("===========================================");

    return res.status(500).json({
      success: false,
      message:
        error?.message || "Unable to fetch termination records",
    });
  }
}

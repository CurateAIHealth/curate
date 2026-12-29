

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

    const deploymentCollection = db.collection("Deployment");

    const filter: Record<string, any> = {};

    // State filter
    if (state !== "All States") {
      filter.ServiceState = state;
    }

    // Status filter
    if (status !== "All Statuses") {
      filter.Status = status;
    }

    // Month and year filter
    if (month !== "All Months" && year !== "All Years") {
      filter.Month = `${year}-${month}`;
    } else if (year !== "All Years") {
      filter.Month = {
        $regex: `^${year}-`,
      };
    } else if (month !== "All Months") {
      filter.Month = {
        $regex: `-${month}$`,
      };
    }

    // Search filter
    const searchValue = search.trim();

    if (searchValue) {
      const regex = new RegExp(
        escapeRegex(searchValue),
        "i"
      );

      filter.$or = [
        { patientName: regex },
        { ClientName: regex },
        { HCAName: regex },
        { ClientId: regex },
        { HCAId: regex },
        { patientPhone: regex },
        { ClientContact: regex },
        { HCAContact: regex },
        { invoice: regex },
      ];
    }

    const records = await deploymentCollection
      .find(filter, {
        projection: {
          ClientId: 1,
          HCAId: 1,
          ClientName: 1,
          patientName: 1,
          patientPhone: 1,
          ClientContact: 1,
          HCAName: 1,
          HCAContact: 1,

          StartDate: 1,
          EndDate: 1,
          Month: 1,
          Status: 1,
          ServiceState: 1,

          ValidationData: 1,
          PDRStatus: 1,
          Type: 1,

          UpdatedAt: 1,
          UpdatedBy: 1,
        },
      })
      .sort({
        UpdatedAt: -1,
      })
      .limit(1000)
      .toArray();

    const safeRecords = records.map((record) => ({
      ...record,
      _id: record._id.toString(),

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
    console.error("Placement API Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch placement records",
    });
  }
}


import {
  GetDashboardData,
  ClearDashboardCache,
  ClearProfileCache,
} from "@/Lib/auth";
import { NextApiRequest, NextApiResponse } from "next";

type RefreshType =
  | "profile"
  | "registeredUsers"
  | "fullInfo"
  | "deployment";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method Not Allowed",
    });
  }

  console.time("API_DASHBOARD");

  try {
    // Current authenticated user ID comes from StaticInfoPage.
    const {
      userId,
      refreshType,
      Month,
    }: {
      userId?: string;
      refreshType?: RefreshType | RefreshType[];
      Month?: string;
    } = req.body ?? {};

    // Validate the existing request parameters.
    if (!userId || typeof userId !== "string" || !Month || typeof Month !== "string") {
      return res.status(400).json({
        success: false,
        message: "User ID and Month are required.",
      });
    }

    // Existing cache refresh logic — unchanged.
    if (refreshType) {
      const refreshArray = Array.isArray(refreshType)
        ? refreshType
        : [refreshType];

      if (refreshArray.includes("profile")) {
        ClearProfileCache(userId);
      }

      const dashboardTypes = refreshArray.filter(
        (type): type is
          | "registeredUsers"
          | "fullInfo"
          | "deployment" => type !== "profile"
      );

      if (dashboardTypes.length > 0) {
        ClearDashboardCache(dashboardTypes);
      }
    }

    // Existing dashboard fetching logic — unchanged.
    const result = await GetDashboardData(userId, Month);

    return res.status(200).json(result);

  } catch (error) {
    console.error("Dashboard API Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  } finally {
    console.timeEnd("API_DASHBOARD");
  }
}

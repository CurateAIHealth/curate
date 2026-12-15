
import type { NextApiRequest, NextApiResponse } from "next";
import { getAuthSession } from "@/Lib/session";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "Method Not Allowed",
    });
  }

  try {
    const user = await getAuthSession(req);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please sign in again.",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Auth Me Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify session.",
    });
  }
}

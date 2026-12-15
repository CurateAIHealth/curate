
import { NextApiRequest, NextApiResponse } from "next";
import { createAuthSession } from "@/Lib/session";
import { SignIn } from "@/Lib/user.action";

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

  try {
    const result = await SignIn(req.body);

    if (!result.success) {
      return res.status(401).json(result);
    }

    // Validate required authentication fields
    if (
      !result.userId ||
      (result.accountType !== "registration" &&
        result.accountType !== "staff")
    ) {
      console.error("Invalid SignIn response:", result);

      return res.status(500).json({
        success: false,
        message: "Invalid authentication response.",
      });
    }

    await createAuthSession(
      {
        userId: result.userId,
        accountType: result.accountType,
      },
      res
    );

    return res.status(200).json({
      success: true,
      userId: result.userId,
      email: result.email,
      name: result.name,
      accountType: result.accountType,
      accessTabs: result.accessTabs ?? null,
    });
  } catch (error) {
    console.error("Login API Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to sign in.",
    });
  }
}

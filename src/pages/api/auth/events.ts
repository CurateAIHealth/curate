
import { getAuthSession } from "@/Lib/session";
import type { NextApiRequest, NextApiResponse } from "next";


const CHECK_INTERVAL = 2000;

export const config = {
  api: {
    responseLimit: false,
  },
};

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
    // 1. Identify the currently authenticated user.
    // Identity comes from the existing HttpOnly session cookie.
    const initialUser = await getAuthSession(req);

    if (!initialUser) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // 2. Configure Server-Sent Events.
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });

    res.write(": Auth monitor connected\n\n");

    let closed = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (closed) return;

      closed = true;

      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    res.on("close", cleanup);

    // 3. Send logout notification and close the SSE connection.
    const sendForceLogout = (reason: string) => {
      if (closed) return;

      res.write("event: FORCE_LOGOUT\n");
      res.write(
        `data: ${JSON.stringify({
          type: "FORCE_LOGOUT",
          reason,
        })}\n\n`
      );

      cleanup();
      res.end();
    };

    // 4. Check the existing session and employee status.
    const checkSession = async () => {
      if (closed) return;

      try {
        const currentUser = await getAuthSession(req);
console.log("AUTH_SSE_SESSION_CHECK:", {
  initialUser,
  currentUser,
});
        // Session deleted, expired, or employee frozen.
        if (!currentUser) {
          sendForceLogout("Your session is no longer active.");
          return;
        }

        // Ensure the same account remains authenticated.
        if (
          currentUser.userId !== initialUser.userId ||
          currentUser.accountType !== initialUser.accountType
        ) {
          sendForceLogout("Your authentication session changed.");
          return;
        }

        // Keep the connection alive.
        res.write(": heartbeat\n\n");

      } catch (error) {
        // Temporary database/network errors should not
        // automatically log out a valid employee.
        console.error("AUTH_SSE_SESSION_CHECK_ERROR:", error);
      }

      if (!closed) {
        timer = setTimeout(checkSession, CHECK_INTERVAL);
      }
    };

    // Start monitoring.
    timer = setTimeout(checkSession, CHECK_INTERVAL);

  } catch (error) {
    console.error("AUTH_SSE_ERROR:", error);

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Unable to establish authentication monitor",
      });
    }

    res.end();
  }
}

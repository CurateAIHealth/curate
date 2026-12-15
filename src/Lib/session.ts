
import { randomBytes, createHash } from "crypto";
import type { NextApiRequest, NextApiResponse } from "next";
import clientPromise from "@/Lib/db";
import { decrypt } from "@/Lib/Actions";

export const SESSION_COOKIE = "curate_session";

const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

type AccountType = "registration" | "staff";

type AuthUser = {
  userId: string;
  accountType: AccountType;
  name: string;
  email: string;
  accessTabs?: {
    general: string[];
    accounting: string[];
  } | null;
};

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

const cookieOptions = (maxAge: number) =>
  `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;

export async function createAuthSession(
  user: {
    userId: string;
    accountType: AccountType;
  },
  res: NextApiResponse
) {
  const token = randomBytes(32).toString("hex");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION);

  const db = (await clientPromise).db("CurateInformation");

  await db.collection("AuthSessions").insertOne({
    tokenHash: hashToken(token),
    userId: user.userId,
    accountType: user.accountType,
    createdAt: now,
    expiresAt,
  });

  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_DURATION / 1000}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`
  );
}

export async function getAuthSession(
  req: NextApiRequest
): Promise<AuthUser | null> {
  const token = req.cookies[SESSION_COOKIE];

  if (!token) return null;

  const db = (await clientPromise).db("CurateInformation");

  const session = await db.collection("AuthSessions").findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });

  if (!session) return null;

  if (session.accountType === "staff") {
    const staff = await db.collection("StaffInformation").findOne(
      { employeeId: session.userId },
      {
        projection: {
          employeeId: 1,
          name: 1,
          email: 1,
          status: 1,
          accessTabs: 1,
        },
      }
    );

    if (!staff || staff.status !== "Active") {
      await db.collection("AuthSessions").deleteOne({
        _id: session._id,
      });
      return null;
    }

    return {
      userId: staff.employeeId,
      accountType: "staff",
      name: staff.name,
      email: staff.email,
      accessTabs: staff.accessTabs ?? {
        general: [],
        accounting: [],
      },
    };
  }

  if (session.accountType === "registration") {
    const user = await db.collection("Registration").findOne(
      { userId: session.userId },
      {
        projection: {
          userId: 1,
          Email: 1,
          FirstName: 1,
        },
      }
    );

    if (!user) {
      await db.collection("AuthSessions").deleteOne({
        _id: session._id,
      });
      return null;
    }

    return {
      userId: user.userId,
      accountType: "registration",
      name: user.FirstName ?? "",
      email: user.Email ? decrypt(user.Email) : "",
      accessTabs: null,
    };
  }

  // Reject sessions with unknown account types.
  await db.collection("AuthSessions").deleteOne({
    _id: session._id,
  });

  return null;
}

export async function destroyAuthSession(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const token = req.cookies[SESSION_COOKIE];

  if (token) {
    const db = (await clientPromise).db("CurateInformation");

    await db.collection("AuthSessions").deleteOne({
      tokenHash: hashToken(token),
    });
  }

  res.setHeader(
    "Set-Cookie",
    `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${process.env.NODE_ENV === "production" ? "; Secure" : ""}`
  );
}


import type { NextApiRequest, NextApiResponse } from "next";
import { MongoClient, ObjectId, type Filter, type Document } from "mongodb";
import clientPromise from "@/Lib/db";


const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

type CursorPayload = {
  createdAt: string;
  id: string;
};

type ApiResponse = {
  success: boolean;
  message?: string;
  data?: unknown[];
  pagination?: {
    limit: number;
    hasMore: boolean;
    nextCursor: string | null;
  };
};

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const encodeCursor = (payload: CursorPayload) =>
  Buffer.from(JSON.stringify(payload)).toString("base64url");

const decodeCursor = (cursor: string): CursorPayload => {
  const decoded = JSON.parse(
    Buffer.from(cursor, "base64url").toString("utf8")
  );

  if (
    typeof decoded.createdAt !== "string" ||
    !Number.isFinite(Date.parse(decoded.createdAt)) ||
    typeof decoded.id !== "string" ||
    !ObjectId.isValid(decoded.id)
  ) {
    throw new Error("Invalid pagination cursor");
  }

  return decoded;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  res.setHeader("Cache-Control", "private, no-store");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");

    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    const rawLimit = Number(req.query.limit ?? DEFAULT_LIMIT);

    if (!Number.isInteger(rawLimit) || rawLimit < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid limit",
      });
    }

    const limit = Math.min(rawLimit, MAX_LIMIT);

    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().slice(0, 80).toLowerCase()
        : "";

    const status =
      typeof req.query.status === "string"
        ? req.query.status
        : "All";

    const state =
      typeof req.query.state === "string"
        ? req.query.state.trim()
        : "All";

    if (!["All", "Active", "Frozen"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee status",
      });
    }

    if (state.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Invalid state filter",
      });
    }

    const filter: Filter<Document> = {};

    // Status filter
    if (status !== "All") {
      filter.status = status;
    }

    // State filter
    if (state && state !== "All") {
      filter.state = state;
    }

    // Search filter
    if (search) {
      const searchRegex = new RegExp(
        `^${escapeRegex(search)}`
      );

      filter.$or = [
        { nameSearch: searchRegex },
        { emailSearch: searchRegex },
        { employeeIdSearch: searchRegex },
        { phoneSearch: searchRegex },
      ];
    }

    // Cursor pagination
    if (typeof req.query.cursor === "string") {
      const cursor = decodeCursor(req.query.cursor);

      const cursorDate = new Date(cursor.createdAt);
      const cursorId = new ObjectId(cursor.id);

      filter.$and = [
        {
          $or: [
            { createdAt: { $lt: cursorDate } },
            {
              createdAt: cursorDate,
              _id: { $lt: cursorId },
            },
          ],
        },
      ];
    }

    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const collection = db.collection("StaffInformation");

    // Fetch one additional document to detect whether
    // another page exists.
    const employees = await collection
      .find(filter, {
        projection: {
          Password: 0,
          password: 0,
          passwordHash: 0,
          PasswordHash: 0,
        },
      })
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .limit(limit + 1)
      .toArray();

    const hasMore = employees.length > limit;

    const results = hasMore
      ? employees.slice(0, limit)
      : employees;

    const lastEmployee = results[results.length - 1];

    const nextCursor =
      hasMore && lastEmployee
        ? encodeCursor({
            createdAt: new Date(
              lastEmployee.createdAt
            ).toISOString(),
            id: lastEmployee._id.toString(),
          })
        : null;

    // Convert MongoDB ObjectId into a frontend-friendly ID.
    const data = results.map((employee) => ({
      ...employee,
      id: employee._id.toString(),
      _id: undefined,
    }));

    return res.status(200).json({
      success: true,
      data,
      pagination: {
        limit,
        hasMore,
        nextCursor,
      },
    });
  } catch (error) {
    console.error("STAFF_LIST_ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch employees",
    });
  }
}


import type { NextApiRequest, NextApiResponse } from "next";
import { ObjectId } from "mongodb";
import clientPromise from "@/Lib/db";


const DB_NAME = "CurateInformation";
const COLLECTION_NAME = "StaffInformation";

type Status = "Active" | "Frozen";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "PATCH") {
    res.setHeader("Allow", ["PATCH"]);
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    const { id } = req.query;
    const { status } = req.body || {};

    // Validate MongoDB ID
    if (
      typeof id !== "string" ||
      !ObjectId.isValid(id) ||
      new ObjectId(id).toString() !== id
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID",
      });
    }

    // Validate requested status
    if (status !== "Active" && status !== "Frozen") {
      return res.status(400).json({
        success: false,
        message: "Status must be Active or Frozen",
      });
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const staffCollection = db.collection(COLLECTION_NAME);

    const employeeObjectId = new ObjectId(id);

    const result = await staffCollection.updateOne(
      { _id: employeeObjectId },
      {
        $set: {
          status: status as Status,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    const employee = await staffCollection.findOne(
      { _id: employeeObjectId },
      {
        projection: {
          password: 0,
          Password: 0,
          passwordHash: 0,
          PasswordHash: 0,
        },
      }
    );

    return res.status(200).json({
      success: true,
      message:
        status === "Frozen"
          ? "Employee frozen successfully"
          : "Employee activated successfully",
      data: employee,
    });
  } catch (error) {
    console.error("STAFF_STATUS_UPDATE_ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update employee status",
    });
  }
}

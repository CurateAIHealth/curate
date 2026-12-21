
import type { NextApiRequest, NextApiResponse } from "next";
import { ObjectId } from "mongodb";
import clientPromise from "@/Lib/db";


const DB_NAME = "CurateInformation";
const COLLECTION_NAME = "StaffInformation";

const GENERAL_TABS = [
  "Call Enquiry",
  "Deployment",
  "Staff Attendance",
  "Staff Management",
  "Accounts",
  "HCP List",
  "Communication",
  "OTP Validation",
  "Pending PDR",
  "HCP Missing Document",
  "Registration",
  "Notifications",
  "Quality",
  "Company Policy",
  "Training and Knowledge",
];

const ACCOUNTING_TABS = [
  "Timesheet",
  "RevenueAnalytics",
  "HCA Payment",
  "Client Payment",
  "Staff Payment",
  "Invoices",
  "ModifyInvoice",
  "Pending refunds",
  "RefundAccount",
];

function validateTabs(
  tabs: unknown,
  allowedTabs: string[]
): tabs is string[] {
  return (
    Array.isArray(tabs) &&
    tabs.every(
      (tab) =>
        typeof tab === "string" &&
        allowedTabs.includes(tab)
    ) &&
    new Set(tabs).size === tabs.length
  );
}

function validDate(value: unknown): Date | null {
  if (typeof value !== "string" && !(value instanceof Date)) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (!["GET", "PUT"].includes(req.method || "")) {
    res.setHeader("Allow", ["GET", "PUT"]);
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    const { id } = req.query;

    if (
      typeof id !== "string" ||
      !ObjectId.isValid(id)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee ID",
      });
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const staffCollection = db.collection(COLLECTION_NAME);

    const objectId = new ObjectId(id);

    // GET: Fetch employee details
    if (req.method === "GET") {
      const employee = await staffCollection.findOne(
        { _id: objectId },
        {
          projection: {
            password: 0,
            Password: 0,
            passwordHash: 0,
            PasswordHash: 0,
          },
        }
      );

      if (!employee) {
        return res.status(404).json({
          success: false,
          message: "Employee not found",
        });
      }

      return res.status(200).json({
        success: true,
        data: employee,
      });
    }

    // PUT: Update employee details
    const {
      name,
      email,
      phone,
      state,
      department,
      designation,
      joiningDate,
      accessTabs,
    } = req.body || {};

    const allowedFields = [
      "name",
      "email",
      "phone",
      "state",
      "department",
      "designation",
      "joiningDate",
      "accessTabs",
    ];

    const unexpectedFields = Object.keys(req.body || {}).filter(
      (key) => !allowedFields.includes(key)
    );

    if (unexpectedFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Unsupported fields supplied",
        fields: unexpectedFields,
      });
    }

    const update: Record<string, unknown> = {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Valid employee name is required",
        });
      }

      update.name = name.trim();
      update.nameSearch = name.trim().toLowerCase();
    }

    if (email !== undefined) {
      if (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid email is required",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      const existingEmail = await staffCollection.findOne({
        email: normalizedEmail,
        _id: { $ne: objectId },
      });

      if (existingEmail) {
        return res.status(409).json({
          success: false,
          message: "Email already belongs to another employee",
        });
      }

      update.email = normalizedEmail;
      update.emailSearch = normalizedEmail;
    }

    if (phone !== undefined) {
      if (
        typeof phone !== "string" ||
        !/^\+?[0-9]{10,15}$/.test(phone.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid phone number is required",
        });
      }

      update.phone = phone.trim();
      update.phoneSearch = phone.trim();
    }

    for (const field of [
      "state",
      "department",
      "designation",
    ] as const) {
      const value = req.body[field];

      if (value !== undefined) {
        if (typeof value !== "string" || !value.trim()) {
          return res.status(400).json({
            success: false,
            message: `Valid ${field} is required`,
          });
        }

        update[field] = value.trim();
      }
    }

    if (joiningDate !== undefined) {
      const date = validDate(joiningDate);

      if (!date) {
        return res.status(400).json({
          success: false,
          message: "Invalid joining date",
        });
      }

      update.joiningDate = date;
    }

    if (accessTabs !== undefined) {
      if (
        !accessTabs ||
        typeof accessTabs !== "object" ||
        Array.isArray(accessTabs) ||
        !validateTabs(accessTabs.general, GENERAL_TABS) ||
        !validateTabs(accessTabs.accounting, ACCOUNTING_TABS)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid tab permissions",
        });
      }

      update.accessTabs = {
        general: accessTabs.general,
        accounting: accessTabs.accounting,
      };
    }

    if (Object.keys(update).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    update.updatedAt = new Date();

    const result = await staffCollection.updateOne(
      { _id: objectId },
      { $set: update }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    const updatedEmployee = await staffCollection.findOne(
      { _id: objectId },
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
      message: "Employee updated successfully",
      data: updatedEmployee,
    });
  } catch (error) {
    console.error("STAFF API ERROR:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return res.status(409).json({
        success: false,
        message: "Email or employee ID already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}

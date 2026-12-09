
import type { NextApiRequest, NextApiResponse } from "next";

import bcrypt from "bcryptjs";
import clientPromise from "@/Lib/db";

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
  "Revenue Analytics",
  "HCA Payment",
  "Client Payment",
  "Staff Payment",
  "Invoices",
  "Modify Invoice",
  "Pending Refunds",
];

type RegisterResponse = {
  success: boolean;
  message: string;
  data?: {
    id: string;
    employeeId: string;
    name: string;
    email: string;
    status: string;
    accessTabs: {
      general: string[];
      accounting: string[];
    };
  };
};

const isValidPassword = (password: string) =>
  password.length >= 8 &&
  /[A-Z]/.test(password) &&
  /[a-z]/.test(password) &&
  /\d/.test(password) &&
  /[^A-Za-z0-9]/.test(password);

const validateTabs = (
  tabs: unknown,
  allowedTabs: string[]
): string[] | null => {
  if (!Array.isArray(tabs)) return null;

  if (
    !tabs.every(
      (tab) =>
        typeof tab === "string" &&
        allowedTabs.includes(tab)
    )
  ) {
    return null;
  }

  return [...new Set(tabs)];
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<RegisterResponse>
) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");

    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    const {
      name,
      email,
      phone,
      state,
      department,
      designation,
      joiningDate,
      password,
      confirmPassword,
      accessTabs,
    } = req.body ?? {};

    // Basic validation
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof phone !== "string" ||
      typeof state !== "string" ||
      typeof department !== "string" ||
      typeof designation !== "string" ||
      typeof joiningDate !== "string" ||
      typeof password !== "string" ||
      typeof confirmPassword !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration information",
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanState = state.trim();
    const cleanDepartment = department.trim();
    const cleanDesignation = designation.trim();

    

    if (!isValidPassword(password)) {
      return res.status(400).json({
        success: false,
        message: "Password does not meet security requirements",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Passwords do not match",
      });
    }

    const joiningDateObj = new Date(
      `${joiningDate}T00:00:00.000Z`
    );

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(joiningDate) ||
      Number.isNaN(joiningDateObj.getTime()) ||
      joiningDateObj.toISOString().slice(0, 10) !== joiningDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid joining date",
      });
    }

    // Validate employee permissions
    const generalTabs = validateTabs(
      accessTabs?.general,
      GENERAL_TABS
    );

    const accountingTabs = validateTabs(
      accessTabs?.accounting,
      ACCOUNTING_TABS
    );

    if (!generalTabs || !accountingTabs) {
      return res.status(400).json({
        success: false,
        message: "Invalid employee tab permissions",
      });
    }

    // MongoDB connection
    const cluster = await clientPromise;
    const db = cluster.db("CurateInformation");

    const collection = db.collection("StaffInformation");
    const counters = db.collection<{
      _id: string;
      sequence: number;
      createdAt?: Date;
    }>("Counters");

    // Check existing email
    const existingEmployee = await collection.findOne(
      { email: cleanEmail },
      { projection: { _id: 1 } }
    );

    if (existingEmployee) {
      return res.status(409).json({
        success: false,
        message: "An employee with this email already exists",
      });
    }

    // Secure password hashing
    const passwordHash = await bcrypt.hash(password, 12);

    // Atomic employee ID generation
    const counter = await counters.findOneAndUpdate(
      { _id: "staffEmployeeId" },
      {
        $inc: { sequence: 1 },
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      {
        upsert: true,
        returnDocument: "after",
      }
    );

    if (!counter || !Number.isSafeInteger(counter.sequence)) {
      throw new Error("Unable to generate employee ID");
    }

    const employeeId = `EMP${String(
      counter.sequence
    ).padStart(5, "0")}`;

    const now = new Date();

    const employee = {
      employeeId,

      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,

      state: cleanState,
      department: cleanDepartment,
      designation: cleanDesignation,

      joiningDate: joiningDateObj,

      status: "Active" as const,

      accessTabs: {
        general: generalTabs,
        accounting: accountingTabs,
      },

      // Search-optimized fields
      nameSearch: cleanName.toLowerCase(),
      emailSearch: cleanEmail,
      employeeIdSearch: employeeId.toLowerCase(),
      phoneSearch: cleanPhone,

      passwordHash,

      createdAt: now,
      updatedAt: now,
    };

    const result = await collection.insertOne(employee);

    return res.status(201).json({
      success: true,
      message: "Employee registered successfully",

      data: {
        id: result.insertedId.toString(),
        employeeId,
        name: cleanName,
        email: cleanEmail,
        status: "Active",
        accessTabs: {
          general: generalTabs,
          accounting: accountingTabs,
        },
      },
    });

  } catch (error: unknown) {
    // Duplicate unique-index protection
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return res.status(409).json({
        success: false,
        message: "Employee email or ID already exists",
      });
    }

    console.error("STAFF_REGISTER_ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to register employee",
    });
  }
}

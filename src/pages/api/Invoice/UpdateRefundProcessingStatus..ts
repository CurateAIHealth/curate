
import clientPromise from "@/Lib/db";
import type { NextApiRequest, NextApiResponse } from "next";


type RefundProcessingStatus = "Pending" | "Completed";

const getDateKey = (value: unknown): string | null => {
  if (!value) return null;

  const dateString = String(value).trim();

  // DD/MM/YYYY
  const dmy = dateString.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

  if (dmy) {
    return `${dmy[1].padStart(2, "0")}/${dmy[2].padStart(2, "0")}/${dmy[3]}`;
  }

  // YYYY-MM-DD
  const ymd = dateString.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (ymd) {
    return `${ymd[3]}/${ymd[2]}/${ymd[1]}`;
  }

  const parsed = new Date(dateString);

  if (!Number.isNaN(parsed.getTime())) {
    return `${String(parsed.getDate()).padStart(2, "0")}/${String(
      parsed.getMonth() + 1
    ).padStart(2, "0")}/${parsed.getFullYear()}`;
  }

  return null;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  console.log("UpdateRefundProcessingStatus: Request started");

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed.",
    });
  }

  try {
    console.log("UpdateRefundProcessingStatus: Parsing request body");

    const { Client_Id, ServiceStartDate, RefundProcessingStatus } = req.body ?? {};

    const clientId = String(Client_Id ?? "").trim();

    if (!clientId || !ServiceStartDate) {
      return res.status(400).json({
        success: false,
        message: "Client ID and service start date are required.",
      });
    }

    if (
      !["Pending", "Completed"].includes(RefundProcessingStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid refund processing status.",
      });
    }

    const requestedDateKey = getDateKey(ServiceStartDate);

    if (!requestedDateKey) {
      return res.status(400).json({
        success: false,
        message: "Invalid service start date.",
      });
    }

    console.log("UpdateRefundProcessingStatus: Connecting to MongoDB");

    const client = await clientPromise;
    const db = client.db("CurateInformation");
    const collection = db.collection("Invoices");

    const invoices = await collection
      .find(
        { ClienId: clientId },
        {
          projection: {
            _id: 1,
            SeriviceStartDate: 1,
          },
        }
      )
      .toArray();

    const matchingInvoice = invoices.find(
      (invoice) =>
        getDateKey(invoice.SeriviceStartDate) === requestedDateKey
    );

    if (!matchingInvoice) {
      return res.status(404).json({
        success: false,
        message: "No matching invoice found for this client and service date.",
      });
    }

    console.log("UpdateRefundProcessingStatus: Updating invoice");

    const result = await collection.updateOne(
      { _id: matchingInvoice._id },
      {
        $set: {
          RefundProcessingStatus:
            RefundProcessingStatus as RefundProcessingStatus,
          updatedAt: new Date().toISOString(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Invoice not found.",
      });
    }

    console.log("UpdateRefundProcessingStatus: Successfully updated");

    return res.status(200).json({
      success: true,
      message: "Refund processing status updated successfully.",
      data: {
        Client_Id: clientId,
        ServiceStartDate,
        RefundProcessingStatus,
      },
    });
  } catch (error) {
    console.error("UpdateRefundProcessingStatus: Request failed", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error while updating refund status.",
    });
  }
}


import type { NextApiRequest, NextApiResponse } from "next";
import { randomUUID } from "crypto";
import clientPromise from "@/Lib/db";


export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    const {
      pendingRefundClient,
      pendingRefundDetails,
      amount,
      reason,
      createdBy,
    } = req.body;
console.log("CreatePendingRefundAccount: Received request body:",pendingRefundClient);
    if (!pendingRefundClient || !pendingRefundDetails) {
      return res.status(400).json({
        success: false,
        message: "Client or refund details are missing.",
      });
    }

    const clientId =
      pendingRefundClient.ClientId ??
      pendingRefundClient.Client_Id ??
      pendingRefundClient.ClienId ??
      pendingRefundClient.ClientID;

    const serviceStartDate =
      pendingRefundClient.ServiceStartDate ??
      pendingRefundClient.SeriviceStartDate ??
      pendingRefundClient.StartDate ??
      pendingRefundClient.DeployDate;

    const refundAmount = Number(amount);
console.log("CreatePendingRefundAccount: Received request with data:", { refundAmount, clientId, serviceStartDate });
    if (!clientId || !serviceStartDate) {
      return res.status(400).json({
        success: false,
        message: "Client ID or service start date is missing.",
      });
    }

    if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "A valid refund amount greater than zero is required.",
      });
    }

    const client = await clientPromise;
    const db = client.db("CurateInformation");
    const collection = db.collection("PendingRefundAccounts");

    // Prevent duplicate refund requests for the same service period.
    const existingRefund = await collection.findOne({
      clientId: String(clientId),
      serviceStartDate: String(serviceStartDate),
    });

    if (existingRefund) {
      return res.status(409).json({
        success: false,
        message: "A refund request already exists for this client and service period.",
        refundId: existingRefund.refundId,
      });
    }

    const now = new Date();

    const clientName =
      pendingRefundClient.ClientName ||
      pendingRefundClient.PatientName ||
      pendingRefundClient.name ||
      "Client";

    const invoice =
      pendingRefundDetails.Invoice ||
      pendingRefundDetails.InvoiceNumber ||
      pendingRefundDetails.InvoiceNumbers ||
      pendingRefundClient.Invoice ||
      "";

    const refundRecord = {
      refundId: `REF-${randomUUID()}`,

      // Reference workflow fields
      clientName,
      clientId: String(clientId),
      invoice,
      amount: refundAmount,
      reason: reason || "Refund payable to client",
      requestDate: now,
      status: "Pending",
      processingNote: "",
      transactionId: "",
      completedDate: "",

      // Service identification
      serviceStartDate: String(serviceStartDate),

      // Financial calculation snapshot
      totalClientAmount: Number(
        pendingRefundDetails.TotalClientAmount || 0
      ),
      totalPaid: Number(pendingRefundDetails.TotalPaid || 0),
      totalDue: Number(pendingRefundDetails.TotalDue || 0),
      totalRefund: Number(pendingRefundDetails.TotalRefund || 0),
      finalClientDue:
        Number(pendingRefundDetails.TotalDue || 0) -
        Number(pendingRefundDetails.TotalRefund || 0),

      totalInvoices: Number(
        pendingRefundDetails.TotalInvoices || 0
      ),

      // Preserve complete original information
      pendingRefundClient,
      pendingRefundDetails,

      createdBy: createdBy || "",
      createdAt: now,
      updatedAt: now,
    };

    const result = await collection.insertOne(refundRecord);

    return res.status(201).json({
      success: true,
      message: "Refund request created successfully.",
      refundId: refundRecord.refundId,
      insertedId: result.insertedId,
      data: refundRecord,
    });

  } catch (error: any) {
    console.error("CreatePendingRefundAccount Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create refund request.",
      error: error.message,
    });
  }
}


import clientPromise from "@/Lib/db";
import type { NextApiRequest, NextApiResponse } from "next";


type RefundStatus = "Pending" | "Processing" | "Completed";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    const client = await clientPromise;
    const db = client.db("CurateInformation");
    const collection = db.collection("PendingRefundAccounts");

    // Fetch real refund records
    if (req.method === "GET") {
      const refunds = await collection
        .find({})
        .sort({ createdAt: -1 })
        .toArray();

     return res.status(200).json({
  success: true,
  refunds: refunds.map((item: any) => ({
    id: item.refundId,
    clientName: item.clientName ?? "",
    clientId: String(item.clientId ?? ""),
    invoice: item.invoice ?? "",
    amount: Number(item.amount) || 0,
    reason: item.reason ?? "",
    requestDate: item.requestDate ?? "",
    status: item.status,
    processingNote: item.processingNote ?? "",
    transactionId: item.transactionId ?? "",
    completedDate: item.completedDate ?? "",

    // Include complete MongoDB document
    details: {
      ...item,
      _id: String(item._id),
    },
  })),
});
    }

    // Update refund status
    if (req.method === "PATCH") {
      const {
        refundId,
        action,
        processingNote = "",
        transactionId = "",
      } = req.body ?? {};

      if (!refundId || !action) {
        return res.status(400).json({
          success: false,
          message: "Refund ID and action are required.",
        });
      }

      const refund = await collection.findOne({ refundId });

      if (!refund) {
        return res.status(404).json({
          success: false,
          message: "Refund record not found.",
        });
      }

      let currentStatus = refund.status as RefundStatus;
      let nextStatus: RefundStatus;
      let updateFields: Record<string, unknown> = {
        updatedAt: new Date(),
      };

      if (action === "start") {
        if (currentStatus !== "Pending") {
          return res.status(400).json({
            success: false,
            message: "Only Pending refunds can be moved to Processing.",
          });
        }

        nextStatus = "Processing";
        updateFields.processingNote = String(processingNote).trim();
      } else if (action === "complete") {
        if (currentStatus !== "Processing") {
          return res.status(400).json({
            success: false,
            message: "Only Processing refunds can be completed.",
          });
        }

        if (!String(transactionId).trim()) {
          return res.status(400).json({
            success: false,
            message: "Transaction reference is required.",
          });
        }

        nextStatus = "Completed";
        updateFields.processingNote = String(processingNote).trim();
        updateFields.transactionId = String(transactionId).trim();
        updateFields.completedDate = new Date().toLocaleString("en-IN");
      } else if (action === "revert") {
        if (currentStatus === "Processing") {
          nextStatus = "Pending";
          updateFields.processingNote = String(processingNote).trim();
        } else if (currentStatus === "Completed") {
          nextStatus = "Processing";
          updateFields.processingNote = String(processingNote).trim();
          // Keep the existing transactionId when reverting.
          updateFields.completedDate = "";
        } else {
          return res.status(400).json({
            success: false,
            message: "This refund cannot be reverted.",
          });
        }
      } else {
        return res.status(400).json({
          success: false,
          message: "Invalid refund action.",
        });
      }

      updateFields.status = nextStatus;

      // Include the old status in the filter to prevent stale updates.
      const result = await collection.updateOne(
        { refundId, status: currentStatus },
        { $set: updateFields }
      );

      if (result.modifiedCount !== 1) {
        return res.status(409).json({
          success: false,
          message: "Refund was updated by another user. Refresh and try again.",
        });
      }



      // Fetch complete updated MongoDB document
const updatedRefund = await collection.findOne({ refundId });

if (!updatedRefund) {
  return res.status(404).json({
    success: false,
    message: "Updated refund record not found.",
  });
}

return res.status(200).json({
  success: true,
  message: `Refund moved to ${nextStatus}.`,
  refund: {
    id: updatedRefund.refundId,
    clientName: updatedRefund.clientName ?? "",
    clientId: String(updatedRefund.clientId ?? ""),
    invoice: updatedRefund.invoice ?? "",
    amount: Number(updatedRefund.amount) || 0,
    reason: updatedRefund.reason ?? "",
    requestDate: updatedRefund.requestDate ?? "",
    status: updatedRefund.status,
    processingNote: updatedRefund.processingNote ?? "",
    transactionId: updatedRefund.transactionId ?? "",
    completedDate: updatedRefund.completedDate ?? "",

    // Return all original MongoDB fields
    details: JSON.parse(JSON.stringify(updatedRefund)),
  },
});
    }

    res.setHeader("Allow", ["GET", "PATCH"]);
    return res.status(405).json({
      success: false,
      message: "Method not allowed.",
    });
  } catch (error) {
    console.error("PendingRefundAccounts API error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while handling refund records.",
    });
  }
}

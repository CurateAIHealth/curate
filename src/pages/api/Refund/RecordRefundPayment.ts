

import clientPromise from "@/Lib/db";
import type { NextApiRequest, NextApiResponse } from "next";

const PAYMENT_METHODS = [
  "upi",
  "phonepe",
  "googlepay",
  "paytm",
  "cash",
  "creditcard",
  "debitcard",
  "rupay",
  "netbanking",
  "banktransfer",
  "imps",
  "neft",
  "rtgs",
  "amazonpay",
  "mobikwik",
  "freecharge",
];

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
      
RefundAccountId
,
      
ServiceStartDate
,
      Amount,
      PaymentMethod,
      TransactionId,
      PaymentDate,
      Receipt,
    } = req.body;

    // Basic validation
    if (!RefundAccountId || !ServiceStartDate) {
      return res.status(400).json({
        success: false,
        message: "Client ID and Service Start Date are required",
      });
    }

    const refundAmount = Number(Amount);

    if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid refund amount",
      });
    }

    if (!PAYMENT_METHODS.includes(PaymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    if (
      PaymentMethod !== "cash" &&
      !String(TransactionId || "").trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Transaction ID / UTR is required",
      });
    }

    if (
      !PaymentDate ||
      !/^\d{4}-\d{2}-\d{2}$/.test(PaymentDate) ||
      !Number.isFinite(Date.parse(`${PaymentDate}T00:00:00Z`)) ||
      new Date(`${PaymentDate}T00:00:00Z`)
        .toISOString()
        .slice(0, 10) !== PaymentDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment date",
      });
    }

    if (
      Receipt !== null &&
      Receipt !== undefined &&
      typeof Receipt !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid receipt",
      });
    }

    // MongoDB Connection
    const Cluster = await clientPromise;
    const db = Cluster.db("CurateInformation");
    const collection = db.collection("Invoices");

    // Refund transaction
    const refundTransaction = {
      paymentType: "refund",
      amount: refundAmount,
      paymentMethod: PaymentMethod,
      transactionId: String(TransactionId || "").trim(),
      receipt: Receipt || null,
      PaymentDate,
    };

    // Find matching invoice and atomically append refund
    const result = await collection.updateOne(
      {
        ClienId: RefundAccountId,
        SeriviceStartDate: ServiceStartDate,

       

        // Prevent duplicate refund transactions
        Trasaction: {
          $not: {
            $elemMatch: {
              paymentType: "refund",
            },
          },
        },

        // Ensure amount matches invoice refund amount
        RefundAmount: refundAmount,
      },
      {
        $push: {
          Trasaction: refundTransaction,
        }as any,
        $set: {
          RefundProcessingStatus: "Completed",
          RefundPaidAmount: refundAmount,
          RefundPaidDate: PaymentDate,
          RefundPaymentUpdatedAt: new Date().toISOString(),
        },
      }
    );

    if (result.modifiedCount === 0) {
      const invoice = await collection.findOne({
        ClienId: RefundAccountId,
        SeriviceStartDate: ServiceStartDate,
      });

      if (!invoice) {
        return res.status(404).json({
          success: false,
          message: "Matching invoice not found",
        });
      }

      if (
        invoice.Trasaction?.some(
          (item: any) => item.paymentType === "refund"
        )
      ) {
        return res.status(409).json({
          success: false,
          message: "Refund payment already recorded",
        });
      }

      if (invoice.RefundProcessingStatus !== "Pending") {
        return res.status(409).json({
          success: false,
          message: "Refund is not in Pending status",
        });
      }

      if (Number(invoice.RefundAmount) !== refundAmount) {
        return res.status(400).json({
          success: false,
          message: "Refund amount does not match invoice",
        });
      }

      return res.status(400).json({
        success: false,
        message: "Unable to update refund transaction",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Refund payment recorded successfully",
      data: {
        RefundAccountId,
        ServiceStartDate,
        Amount: refundAmount,
        RefundProcessingStatus: "Completed",
      },
    });

  } catch (error) {
    console.error("RecordRefundPayment API Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error while recording refund payment",
    });
  }
}

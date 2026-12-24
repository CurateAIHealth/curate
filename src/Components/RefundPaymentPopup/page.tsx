"use client";

import axios from "axios";
import React, { ChangeEvent, FC, useEffect, useState } from "react";

type RefundPaymentMethod =
  | ""
  | "upi"
  | "phonepe"
  | "googlepay"
  | "paytm"
  | "cash"
  | "creditcard"
  | "debitcard"
  | "rupay"
  | "netbanking"
  | "banktransfer"
  | "imps"
  | "neft"
  | "rtgs"
  | "amazonpay"
  | "mobikwik"
  | "freecharge";

export interface RefundPaymentData {
  RefundAccountId: string;
  ServiceStartDate: string;
  Amount: number;
  PaymentMethod: RefundPaymentMethod;
  TransactionId: string;
  PaymentDate: string;
  Receipt: string | null;
}

interface RefundPaymentPopupProps {
  open: boolean;
  loading?: boolean;

  ClientId: any;
  ServiceStartDate: string;

  RefundAmount: number;

  onClose: () => void;
  onSubmit: (data: RefundPaymentData) => Promise<void> | void;
}

interface FormState {
  paymentMethod: RefundPaymentMethod;
  transactionId: string;
  receipt: string | null;
}

const initialState: FormState = {
  paymentMethod: "",
  transactionId: "",
  receipt: null,
};

const RefundPaymentPopup: FC<RefundPaymentPopupProps> = ({
  open,
  loading = false,
  ClientId,
  ServiceStartDate,
  RefundAmount,
  onClose,
  onSubmit,
}) => {
  const [form, setForm] = useState<FormState>(initialState);
  const [paymentDate, setPaymentDate] = useState("");
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
console.log("RefundPaymentPopup Props:", { open, loading, ClientId, ServiceStartDate, RefundAmount });
  useEffect(() => {
    if (open) {
      setForm(initialState);
      setPaymentDate(new Date().toLocaleDateString("en-CA"));
      setUploadMessage("");
      setErrors({});
      setUploading(false);
      setSubmitting(false);
    }
  }, [open]);

  if (!open) return null;

  const updateField = <K extends keyof FormState>(
    key: K,
    value: FormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!ClientId?.trim()) {
        newErrors.ClientId = "Client ID is missing";
        }

    if (!Number.isFinite(RefundAmount) || RefundAmount <= 0) {
      newErrors.amount = "Invalid refund amount";
    }

    if (!form.paymentMethod) {
      newErrors.paymentMethod = "Select refund payment method";
    }

    if (
      form.paymentMethod &&
      form.paymentMethod !== "cash" &&
      !form.transactionId.trim()
    ) {
      newErrors.transactionId = "Enter transaction ID / UTR";
    }

    if (!paymentDate) {
      newErrors.paymentDate = "Select refund payment date";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setUploadMessage("File too large. Maximum allowed size is 10MB.");
      e.target.value = "";
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "application/pdf",
    ];

    if (!allowedTypes.includes(file.type)) {
      setUploadMessage("Only JPG, PNG, WEBP, GIF and PDF files are allowed.");
      e.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploading(true);
      setUploadMessage("Uploading refund receipt...");

      const res = await axios.post("/api/Upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (!res.data?.url) {
        throw new Error("Upload URL not received");
      }

      updateField("receipt", res.data.url);
      setUploadMessage("Refund receipt uploaded successfully.");
    } catch (error) {
      console.error("Refund receipt upload error:", error);
      setUploadMessage("Refund receipt upload failed.");
      updateField("receipt", null);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (submitting || uploading || loading) return;

    if (!validate()) return;

    try {
      setSubmitting(true);
      setUploadMessage("Recording refund payment...");

      await onSubmit({
        RefundAccountId: String(ClientId),
        ServiceStartDate: ServiceStartDate,
        Amount: Number(RefundAmount),
        PaymentMethod: form.paymentMethod,
        TransactionId: form.transactionId.trim(),
        PaymentDate: paymentDate,
        Receipt: form.receipt,
      });

    } catch (error) {
      console.error("Refund payment submission error:", error);
      setUploadMessage("Unable to record refund payment.");
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = loading || submitting || uploading;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
      <div className="w-full max-w-lg max-h-[95vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <img
              src="/Icons/Curate-logoq.png"
              alt="Curate Logo"
              className="h-11"
            />

            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                Record Refund Payment
              </h2>
              <p className="text-xs text-gray-500">
                Payment made to client
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="text-2xl text-gray-500 hover:text-gray-700 disabled:opacity-50"
          >
            ×
          </button>
        </div>

        <div className="space-y-5 px-4 py-5 sm:px-6">

          {/* Refund Amount */}
          <div className="rounded-xl border border-green-200 bg-green-50 p-4">
            <p className="text-sm font-medium text-green-800">
              Total Refund Amount Payable
            </p>

            <h3 className="mt-1 text-2xl font-bold text-green-700">
              ₹
              {Number(RefundAmount || 0).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </h3>

            <p className="mt-1 text-xs text-green-700">
              Full refund payment
            </p>
          </div>

          {errors.RefundAccountId && (
            <p className="text-xs text-red-500">
              {errors.RefundAccountId}
            </p>
          )}

          {/* Amount */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Refund Amount
            </label>

            <input
              type="number"
              value={RefundAmount}
              disabled
              className="w-full rounded-lg border border-gray-300 bg-gray-100 px-3 py-2 text-sm"
            />

            {errors.amount && (
              <p className="mt-1 text-xs text-red-500">
                {errors.amount}
              </p>
            )}
          </div>

          {/* Payment Method */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Refund Payment Method
            </label>

            <select
              value={form.paymentMethod}
              onChange={(e) =>
                updateField(
                  "paymentMethod",
                  e.target.value as RefundPaymentMethod
                )
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500"
            >
              <option value="">Select Refund Payment Method</option>

              <optgroup label="Popular">
                <option value="upi">UPI</option>
                <option value="phonepe">PhonePe</option>
                <option value="googlepay">Google Pay</option>
                <option value="paytm">Paytm</option>
                <option value="cash">Cash</option>
              </optgroup>

              <optgroup label="Cards">
                <option value="creditcard">Credit Card</option>
                <option value="debitcard">Debit Card</option>
                <option value="rupay">RuPay Card</option>
              </optgroup>

              <optgroup label="Bank Transfer">
                <option value="netbanking">Net Banking</option>
                <option value="banktransfer">Bank Transfer</option>
                <option value="imps">IMPS</option>
                <option value="neft">NEFT</option>
                <option value="rtgs">RTGS</option>
              </optgroup>

              <optgroup label="Wallets">
                <option value="amazonpay">Amazon Pay</option>
                <option value="mobikwik">MobiKwik</option>
                <option value="freecharge">Freecharge</option>
              </optgroup>
            </select>

            {errors.paymentMethod && (
              <p className="mt-1 text-xs text-red-500">
                {errors.paymentMethod}
              </p>
            )}
          </div>

          {/* Transaction ID */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Transaction ID / UTR
            </label>

            <input
              type="text"
              value={form.transactionId}
              onChange={(e) =>
                updateField("transactionId", e.target.value)
              }
              placeholder="Enter transaction ID / UTR"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500"
            />

            {errors.transactionId && (
              <p className="mt-1 text-xs text-red-500">
                {errors.transactionId}
              </p>
            )}
          </div>

          {/* Payment Date */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Refund Payment Date
            </label>

            <input
              type="date"
              value={paymentDate}
              onChange={(e) => {
                setPaymentDate(e.target.value);
                setErrors((prev) => ({
                  ...prev,
                  paymentDate: "",
                }));
              }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-green-500"
            />

            {errors.paymentDate && (
              <p className="mt-1 text-xs text-red-500">
                {errors.paymentDate}
              </p>
            )}
          </div>

          {/* Receipt */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Upload Refund Payment Receipt
            </label>

            <input
              type="file"
              accept="image/*,.pdf"
              onChange={handleFile}
              disabled={isBusy}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-green-50 file:px-3 file:py-1"
            />

            {form.receipt && (
              <a
                href={form.receipt}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-xs font-medium text-blue-600 underline"
              >
                View uploaded receipt
              </a>
            )}

            <p className="mt-1 text-xs text-gray-500">
              Maximum file size: 10MB.
            </p>
          </div>

        </div>

        {/* Footer */}
        <div className="flex flex-col gap-3 border-t px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">

          {uploadMessage && (
            <p
              className={`rounded-lg px-3 py-2 text-xs font-medium ${
                uploadMessage.includes("successfully")
                  ? "border border-green-200 bg-green-50 text-green-700"
                  : uploadMessage.includes("failed") ||
                    uploadMessage.includes("Unable")
                  ? "border border-red-200 bg-red-50 text-red-700"
                  : "border border-yellow-200 bg-yellow-50 text-yellow-700"
              }`}
            >
              {uploadMessage}
            </p>
          )}

          <div className="flex w-full justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={isBusy}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {uploading
                ? "Uploading..."
                : submitting
                ? "Recording..."
                : "Record Refund Payment"}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default RefundPaymentPopup;
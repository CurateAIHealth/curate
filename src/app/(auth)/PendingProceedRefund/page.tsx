"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { LoadingData } from "@/Components/Loading/page";

type RefundStatus = "Pending" | "Processing" | "Completed";

type Refund = {
  id: string;
  clientName: string;
  clientId: string;
  invoice: string;
  amount: number;
  reason: string;
  requestDate: string;
  status: RefundStatus;
  processingNote: string;
  transactionId: string;
  completedDate: string;
  details?: Record<string, any>;
};
// Sample client names and refund records for UI testing only.


const statuses: RefundStatus[] = ["Pending", "Processing", "Completed"];
const formatIndianDateTime = (date: string | Date) => {
  return new Date(date).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};
const statusMeta: Record<RefundStatus, { icon: typeof Clock3; tone: string; active: string; description: string }> = {
  Pending: {
    icon: Clock3,
    tone: "text-amber-700 bg-amber-50 border-amber-200",
    active: "bg-amber-500 text-white border-amber-500",
    description: "Refund requests waiting to be started",
  },
  Processing: {
    icon: RefreshCw,
    tone: "text-blue-700 bg-blue-50 border-blue-200",
    active: "bg-blue-600 text-white border-blue-600",
    description: "Refund requests currently being handled",
  },
  Completed: {
    icon: CheckCircle2,
    tone: "text-emerald-700 bg-emerald-50 border-emerald-200",
    active: "bg-emerald-600 text-white border-emerald-600",
    description: "Refund requests marked as completed",
  },
};

const currency = (amount: number) =>
  `₹${amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export default function RefundProcessingPage() {
const [refunds, setRefunds] = useState<Refund[]>([]);
const [isLoading, setIsLoading] = useState(true);
const [isUpdating, setIsUpdating] = useState(false);
const [activeTab, setActiveTab] = useState<RefundStatus>("Pending");
const [search, setSearch] = useState("");
const [selectedRefundId, setSelectedRefundId] = useState<string | null>(null);
const [processingNote, setProcessingNote] = useState("");
const [transactionId, setTransactionId] = useState("");
const [message, setMessage] = useState("");
const router = useRouter();


useEffect(() => {
  const fetchRefunds = async () => {
    try {
      setIsLoading(true);

      const response = await fetch(
        "/api/Refund/PendingRefundAccounts"
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load refunds.");
      }

      setRefunds(data.refunds || []);
    } catch (error) {
      console.error("Fetch refunds error:", error);
      setMessage(
        error instanceof Error ? error.message : "Unable to load refunds."
      );
    } finally {
      setIsLoading(false);
    }
  };

  fetchRefunds();
}, []);

const updateRefundStatus = async (
  action: "start" | "complete" | "revert"
) => {
  if (!selectedRefund || isUpdating) return;

  if (action === "complete" && !transactionId.trim()) {
    setMessage("Please enter a transaction reference before completing.");
    return;
  }

  try {
    setIsUpdating(true);
    setMessage("");

    const response = await fetch(
      "/api/Refund/PendingRefundAccounts",
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          refundId: selectedRefund.id,
          action,
          processingNote,
          transactionId,
        }),
      }
    );
console.log("Update refund response:", response);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to update refund.");
    }

    const updatedRefund: Refund = data.refund;

    setRefunds((current) =>
      current.map((item) =>
        item.id === updatedRefund.id ? updatedRefund : item
      )
    );

    setSelectedRefundId(updatedRefund.id);
    setProcessingNote(updatedRefund.processingNote);
    setTransactionId(updatedRefund.transactionId);

    setActiveTab(updatedRefund.status);
    setMessage(data.message);
  } catch (error) {
    console.error("Update refund error:", error);
    setMessage(
      error instanceof Error ? error.message : "Unable to update refund."
    );
  } finally {
    setIsUpdating(false);
  }
};


  const counts = useMemo(() => {
    return statuses.reduce((acc, status) => {
      acc[status] = refunds.filter((item) => item.status === status).length;
      return acc;
    }, {} as Record<RefundStatus, number>);
  }, [refunds]);

  const totals = useMemo(() => {
    return statuses.reduce((acc, status) => {
      acc[status] = refunds
        .filter((item) => item.status === status)
        .reduce((sum, item) => sum + item.amount, 0);
      return acc;
    }, {} as Record<RefundStatus, number>);
  }, [refunds]);

  const selectedRefund = refunds.find((item) => item.id === selectedRefundId) ?? null;
console.log("Selected refund details:", selectedRefund);
  const visibleRefunds = refunds.filter((item) => {
    const q = search.trim().toLowerCase();
    const matchesTab = item.status === activeTab;
    const matchesSearch =
      !q ||
      item.clientName.toLowerCase().includes(q) ||
      item.clientId.toLowerCase().includes(q) ||
      item.invoice.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  const openDetails = (refund: Refund) => {
    setSelectedRefundId(refund.id);
    setProcessingNote(refund.processingNote);
    setTransactionId(refund.transactionId);
    setMessage("");
  };

  const updateSelected = (updates: Partial<Refund>) => {
    if (!selectedRefund) return;
    setRefunds((current) =>
      current.map((item) =>
        item.id === selectedRefund.id ? { ...item, ...updates } : item
      )
    );
  };

 // Move Pending → Processing
const startProcessing = async () => {
  await updateRefundStatus("start");
};

// Move Processing → Completed
const completeRefund = async () => {
  await updateRefundStatus("complete");
};

// Revert Processing → Pending
// Revert Completed → Processing
const revertRefund = async () => {
  await updateRefundStatus("revert");
};



  const closeDetails = () => {
    setSelectedRefundId(null);
    setMessage("");
  };
if(isLoading){
  return <LoadingData />
}
  return (
    <main className="min-h-screen w-full bg-slate-50 px-3 py-4 text-slate-800 sm:px-5 sm:py-5 lg:px-8 lg:py-7">
  
      <div className="mx-auto flex min-h-[calc(100vh-2rem)] w-full max-w-[1800px] flex-col gap-5 sm:min-h-[calc(100vh-2.5rem)] lg:gap-6">
        {/* Page heading */}
        <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white sm:h-14 sm:w-14">
              <img
                 src="Icons/UpdateCurateLogo.png"
                alt="Curate AI Health company logo"
                className="h-full w-full object-contain p-1.5"
                onError={(event) => {
                  event.currentTarget.classList.add("hidden");
                  event.currentTarget.nextElementSibling?.classList.remove("hidden");
                }}
              />
              <div className="hidden h-full w-full items-center justify-center bg-emerald-700 text-white" aria-label="Curate AI Health">
                <svg viewBox="0 0 64 64" className="h-9 w-9" fill="none" aria-hidden="true">
                  <path d="M32 8v48M8 32h48" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
                  <circle cx="32" cy="32" r="20" stroke="currentColor" strokeWidth="4" />
                  <path d="M22 32h20M32 22v20" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                </svg>
              </div>
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl lg:text-3xl">
                Refund Processing
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Track, process and review client refund requests
              </p>
            </div>
          </div>
          <button
              type="button"
              onClick={() => router.push("/SubAccountings")}
              className="w-full shrink-0 rounded-xl cursor-pointer bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 lg:w-auto"
            >
              Dashboard
            </button>
        </header>

        {/* Summary cards */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
          {statuses.map((status) => {
            const Icon = statusMeta[status].icon;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setActiveTab(status)}
                className={`rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5 ${
                  activeTab === status ? "border-slate-400 ring-2 ring-slate-100" : "border-slate-200"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 sm:text-sm">{status} Refunds</p>
                    <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{counts[status]}</p>
                  </div>
                  <span className={`rounded-xl border p-3 ${statusMeta[status].tone}`}>
                    <Icon size={22} />
                  </span>
                </div>
                <p className="mt-3 text-sm font-bold text-slate-700">{currency(totals[status])}</p>
                <p className="mt-1 text-[11px] text-slate-400">Total refund amount</p>
              </button>
            );
          })}
        </section>

        {/* Main workspace */}
        <section className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-4 sm:p-5 lg:p-6">
            <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
              <div>
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">Refund Requests</h2>
                <p className="mt-1 text-xs text-slate-500">Select a stage to view and manage its refund requests.</p>
              </div>
              <div className="relative w-full xl:max-w-sm">
                <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search client or invoice..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-50"
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1.5">
              {statuses.map((status) => {
                const Icon = statusMeta[status].icon;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setActiveTab(status)}
                    className={`flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-3 text-xs font-bold transition sm:gap-2 sm:text-sm ${
                      activeTab === status ? `${statusMeta[status].active} shadow-sm` : "text-slate-500 hover:bg-white hover:text-slate-800"
                    }`}
                  >
                    <Icon size={16} />
                    <span>{status}</span>
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${activeTab === status ? "bg-white/20" : "bg-slate-200"}`}>
                      {counts[status]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-x-auto">
            <table className="hidden w-full min-w-[760px] text-left md:table">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 sm:text-[11px]">
                <tr>
                  
                
                  <th className="px-5 py-4 font-bold">Client</th>
                  <th className="px-5 py-4 font-bold">Invoice</th>
                  <th className="px-5 py-4 font-bold">Refund Amount</th>
                  <th className="px-5 py-4 font-bold">Request Date</th>
                  <th className="px-5 py-4 text-right font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRefunds.map((refund) => (
                  <tr key={refund.id} className="transition hover:bg-slate-50/80">
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-slate-800">{refund.clientName}</p>
                      {/* <p className="mt-1 text-xs text-slate-400">{refund.clientId}</p> */}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-600">{refund.invoice}</td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm font-extrabold text-slate-900">{currency(refund.amount)}</td>
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">{refund.requestDate}</td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => openDetails(refund)}
                        className="rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
                {!isLoading && visibleRefunds.length === 0  && (
                  <tr>
                    <td colSpan={5} className="px-5 py-20 text-center">
                      <Wallet className="mx-auto text-slate-300" size={38} />
                      <p className="mt-3 text-sm font-bold text-slate-700">No {activeTab.toLowerCase()} refunds found</p>
                      <p className="mt-1 text-xs text-slate-400">Try another search or select a different stage.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Mobile cards */}
            <div className="grid gap-3 p-3 sm:p-4 md:hidden">
              {visibleRefunds.map((refund) => (
                <article key={`mobile-${refund.id}`} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900">{refund.clientName}</h3>
                      <p className="mt-0.5 text-xs text-slate-400">{refund.clientId}</p>
                    </div>
                    <p className="shrink-0 text-sm font-extrabold text-slate-900">{currency(refund.amount)}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap justify-between gap-2 text-[11px] text-slate-500">
                    <span>{refund.invoice}</span>
                    <span>{refund.requestDate}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openDetails(refund)}
                    className="mt-4 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
                  >
                    View Details
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Refund details modal */}
      {selectedRefund && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="flex max-h-[96dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[92dvh] sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">Refund Details</h2>
              </div>
              <button type="button" onClick={closeDetails} className="rounded-xl bg-slate-100 p-2 text-slate-500 hover:bg-slate-200" aria-label="Close details">
                <X size={19} />
              </button>
            </div>

            <div className="overflow-y-auto p-4 sm:p-6">
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 sm:p-5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Refund Amount</p>
                <p className="mt-2 text-3xl font-extrabold text-emerald-800 sm:text-4xl">{currency(selectedRefund.amount)}</p>
                <p className="mt-1 text-xs text-emerald-700">{selectedRefund.reason}</p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
                {[
                  ["Client Name", selectedRefund.clientName],
                  
                  ["Invoice", selectedRefund.invoice],
                  ["Request Date", formatIndianDateTime(selectedRefund.requestDate)],
                  ["Current Stage", selectedRefund.status],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0 rounded-xl border border-slate-200 p-3">
                    <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
                    <p className="mt-1 break-words text-xs font-bold text-slate-800">{value}</p>
                  </div>
                ))}
              </div>

{/* Complete Original Refund Details */}
<div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">

  <div className="border-b border-slate-100 bg-slate-50 px-4 py-4">
    <h3 className="text-sm font-bold text-slate-900">
      Complete Refund Information
    </h3>
    <p className="mt-1 text-xs text-slate-500">
      Original information stored in the refund database.
    </p>
  </div>

<div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
  {[
  
    { key: "clientName", label: "Client Name" },

    { key: "contact", label: "Contact" },
    { key: "invoice", label: "Invoice Number" },
    { key: "amount", label: "Refund Amount" },
    // { key: "refundDays", label: "Refund Days" },
    { key: "totalClientAmount", label: "Total Client Amount" },
    { key: "totalPaid", label: "Total Paid" },
    { key: "totalInvoices", label: "Total Invoices" },
    { key: "reason", label: "Refund Reason" },

    { key: "status", label: "Refund Status" },
   
  ].map(({ key, label }) => {
    const value = selectedRefund.details?.[key];
const ContactNumber=selectedRefund.details?.pendingRefundClient?.contact
    return (
      <div
        key={key}
        className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3"
      >
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
          {label}
        </p>

      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
  {key === "contact"
    ? ContactNumber || "-"
    : value === null || value === undefined || value === ""
      ? "-"
      : String(value)}
</p>
      </div>
    );
  })}
</div>
</div>

              <div className="mt-6">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-800">Processing Timeline</h3>
                  <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusMeta[selectedRefund.status].tone}`}>{selectedRefund.status}</span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {statuses.map((status, index) => {
                    const currentIndex = statuses.indexOf(selectedRefund.status);
                    const reached = index <= currentIndex;
                    return (
                      <div key={status} className="relative text-center">
                        <div className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full ${reached ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-400"}`}>
                          {reached ? <Check size={17} /> : index + 1}
                        </div>
                        <p className={`mt-2 text-[10px] font-bold sm:text-xs ${reached ? "text-slate-800" : "text-slate-400"}`}>{status}</p>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-emerald-500 transition-all duration-300" style={{ width: `${((statuses.indexOf(selectedRefund.status) + 1) / 3) * 100}%` }} />
                </div>
              </div>

              {(selectedRefund.status === "Processing" || selectedRefund.status === "Completed") && (
                <div className="mt-5">
                  <label className="block text-xs font-bold text-slate-700">Processing Notes</label>
                  <textarea
                    value={processingNote}
                    onChange={(event) => setProcessingNote(event.target.value)}
                    rows={3}
                    placeholder="Enter processing details..."
                    className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50"
                  />
                  {selectedRefund.status === "Processing" && (
                    <>
                      <label className="mt-4 block text-xs font-bold text-slate-700">Transaction Reference</label>
                      <input
                        value={transactionId}
                        onChange={(event) => setTransactionId(event.target.value)}
                        placeholder="Enter transaction ID..."
                        className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50"
                      />
                    </>
                  )}
                  {selectedRefund.status === "Completed" && (
                    <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                      <p><strong>Transaction:</strong> {selectedRefund.transactionId || "-"}</p>
                      <p className="mt-1"><strong>Completed:</strong> {selectedRefund.completedDate || "-"}</p>
                    </div>
                  )}
                </div>
              )}

              {selectedRefund.status === "Pending" && (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm font-bold text-amber-800">Ready to process</p>
                  <p className="mt-1 text-xs leading-5 text-amber-700">Review the refund details, then move this request to Processing.</p>
                </div>
              )}

              {message && (
                <p className="mt-4 rounded-xl bg-slate-100 p-3 text-xs font-semibold text-slate-700" role="status">{message}</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                {selectedRefund.status !== "Pending" && (
                 <button
  type="button"
  onClick={revertRefund}
  disabled={isUpdating}
  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
>
  <ArrowLeft size={15} />
  {isUpdating ? "Updating..." : `Revert to ${
    selectedRefund.status === "Completed" ? "Processing" : "Pending"
  }`}
</button>
                )}
                <button type="button" onClick={closeDetails} className="rounded-xl px-4 py-3 text-xs font-bold text-slate-500 hover:bg-slate-100">Close</button>
              </div>

              {selectedRefund.status === "Pending" && (
                <button
  type="button"
  onClick={startProcessing}
  disabled={isUpdating}
  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
>
  {isUpdating ? "Updating..." : "Start Processing"}
  <ArrowRight size={15} />
</button>
              )}
              {selectedRefund.status === "Processing" && (
                <button
  type="button"
  onClick={completeRefund}
  disabled={isUpdating}
  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
>
  {isUpdating ? "Updating..." : "Mark as Completed"}
  <CheckCircle2 size={15} />
</button>
              )}
              {selectedRefund.status === "Completed" && (
                <span className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-5 py-3 text-xs font-bold text-emerald-700">
                  <CheckCircle2 size={15} /> Completed
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

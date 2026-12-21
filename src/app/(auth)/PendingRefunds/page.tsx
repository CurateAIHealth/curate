"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  Search,
  Download,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CalendarDays,
  Users,
  MapPin,
  Wallet,
  Clock3,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  Eye,
  X,
  RefreshCw,
  List,
  Minimize2,
  Info,
  Send,
} from "lucide-react";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";

import {
  GetInvoiceInfoforInvoicePage,
  GetInvoiceInfoforAdvanceFilterInvoicePage,
} from "@/Lib/user.action";
import { getDaysInMonth, parseFlexibleDate, rupeeToNumber } from "@/Lib/Actions";
import { LoadingData } from "@/Components/Loading/page";
import { IndianStates, teams } from "@/Lib/Content";
import EmptyState from "@/Components/NoDeployments/page";
import axios from "axios";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

type RefundStatus =
  | "Pending Refund"
  | "Partially Refunded"
  | "Completed Refund"
  | "No Refund";
type RefundProcessingStatus = "Pending" | "Completed";

const REFUND_STATUS_OPTIONS = [
  "All",
  "Pending Refund",
  "Partially Refunded",
  "Completed Refund",
  "No Refund",
] as const;
const getDateKey = (value: any): string => {
  const date = parseDateOnly(value);

  return date
    ? date.toISOString().split("T")[0]
    : "";
};
const parseDateOnly = (value: any): Date | null => {
  if (!value) return null;

  if (value instanceof Date) {
    if (isNaN(value.getTime())) return null;

    return new Date(
      Date.UTC(
        value.getUTCFullYear(),
        value.getUTCMonth(),
        value.getUTCDate()
      )
    );
  }

  const str = String(value).trim();

  let year: number;
  let month: number;
  let day: number;

  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    [year, month, day] = str
      .slice(0, 10)
      .split("-")
      .map(Number);
  } else {
    [day, month, year] = str
      .split(/[/-]/)
      .map(Number);
  }

  if (!year || !month || !day) return null;

  const date = new Date(
    Date.UTC(year, month - 1, day)
  );

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
};
const getInclusiveDays = (
  start: any,
  end: any
): number => {
  const startDate = parseDateOnly(start);
  const endDate = parseDateOnly(end);

  if (
    !startDate ||
    !endDate ||
    endDate < startDate
  ) {
    return 0;
  }

  return (
    Math.floor(
      (endDate.getTime() - startDate.getTime()) /
        86400000
    ) + 1
  );
};
const formatCurrency = (value: unknown) =>
  `₹${(Number(value) || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value: unknown) => {
  if (!value) return "-";
  const parsed =
    value instanceof Date
      ? value
      : parseFlexibleDate(value as string);

  if (!parsed || Number.isNaN(parsed.getTime())) return String(value);

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getRefundStatus = (record: any): RefundStatus => {
  const refundAmount = Number(record?.RefundAmount || 0);
  const refundDays = Number(record?.RefundDays || 0);
  const hasRefundDate = Boolean(record?.RefundDate);

  if (refundAmount > 0 && hasRefundDate) return "Completed Refund";
  if (refundAmount > 0) return "Partially Refunded";
  if (refundDays > 0) return "Pending Refund";

  return "No Refund";
};

const statusClasses: Record<RefundStatus, string> = {
  "Pending Refund": "border-[#fde68a] bg-[#fffbeb] text-[#b45309]",
  "Partially Refunded": "border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]",
  "Completed Refund": "border-[#a7f3d0] bg-[#ecfdf5] text-[#047857]",
  "No Refund": "border-[#e2e8f0] bg-[#f1f5f9] text-[#475569]",
};

const statusIcon = (status: RefundStatus) => {
  switch (status) {
    case "Pending Refund":
      return <Clock3 size={13} />;
    case "Partially Refunded":
      return <AlertCircle size={13} />;
    case "Completed Refund":
      return <CheckCircle2 size={13} />;
    default:
      return <X size={13} />;
  }
};
function DayBadge({ status }: { status: any }) {
 
  const Wrapper = ({ children }: any) => (
    <div className="flex items-center justify-center w-full">
      {children}
    </div>
  );

  if (status === "P"||status === "Present") {
    return (
      <Wrapper>
        <span className="inline-flex items-center justify-center w-8 h-8 text-xs font-semibold rounded-full border-2 text-[#059669] bg-[#ffffff] shadow-sm">
       P
        </span>
      </Wrapper>
    );
  }

  if (status === "HP"||status === "Half Day") {
    return (
      <Wrapper>
        <div className="relative w-8 h-8 rounded-full border-2 border-[#10b981] overflow-hidden shadow-sm flex items-center justify-center text-[10px] font-semibold text-[#059669]">
          <div className="absolute left-0 top-0 w-1/2 h-full bg-[#10b981]" />
          <span className="relative z-10">HP</span>
        </div>
      </Wrapper>
    );
  }

  if (status === "A"||status === "Absent") {
    return (
      <Wrapper>
        <span className="inline-flex items-center justify-center w-8 h-8 text-xs font-semibold rounded-full border-2 border-[#e11d48] text-[#e11d48] bg-[#ffffff] shadow-sm">
          {status}
        </span>
      </Wrapper>
    );
  }

  if (status === "NA") {
    return (
      <Wrapper>
        <span className="inline-flex items-center justify-center w-8 h-8 text-xs font-semibold rounded-full border-2 border-[#6b7280] text-[#4b5563] bg-[#ffffff] shadow-sm">
          {status}
        </span>
      </Wrapper>
    );
  }

  return (
    <Wrapper>
      <span className="inline-flex items-center justify-center w-8 h-8 text-xs font-semibold rounded-full border border-[#9ca3af] text-[#6b7280] bg-[#ffffff] shadow-sm">
        {status}
      </span>
    </Wrapper>
  );
}
function StatusBadge({ status }: { status: RefundStatus }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusClasses[status]}`}
    >
      {statusIcon(status)}
      {status}
    </span>
  );
}

function KpiCard({
  title,
  value,
  helper,
  icon,
  tone,
}: {
  title: string;
  value: string | number;
  helper: string;
  icon: ReactNode;
  tone: "teal" | "blue" | "amber" | "green" | "slate" | "violet";
}) {
  const tones = {
    teal: "bg-[#f0fdfa] text-[#0f766e] ring-[#ccfbf1]",
    blue: "bg-[#eff6ff] text-[#1d4ed8] ring-[#dbeafe]",
    amber: "bg-[#fffbeb] text-[#b45309] ring-[#fef3c7]",
    green: "bg-[#ecfdf5] text-[#047857] ring-[#d1fae5]",
    slate: "bg-[#f1f5f9] text-[#334155] ring-[#e2e8f0]",
    violet: "bg-[#f5f3ff] text-[#6d28d9] ring-[#ede9fe]",
  };

  return (
    <div className="rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#64748b]">{title}</p>
          <p className="mt-2 break-words text-2xl font-bold tracking-tight text-[#0f172a]">
            {value}
          </p>
          <p className="mt-1 text-[11px] text-[#94a3b8]">{helper}</p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

const PDF_UNSUPPORTED_COLOR_FUNCTION = /\b(?:lab|lch|color-mix|device-cmyk)\s*\(/i;

function normalizePdfColorValue(value: string, doc: Document): string {
  // html2canvas does not consistently parse these interpolation color spaces.
  let result = value.replace(
    /\s+in\s+(?:srgb-linear|srgb|lab|lch|hsl|hwb|xyz(?:-d\d+)?)(?:\s+(?:shorter|longer|increasing|decreasing)\s+hue)?/gi,
    ""
  );
  const functionPattern = /\b(lab|lch|color-mix|device-cmyk)\s*\(/gi;
  let match: RegExpExecArray | null;

  while ((match = functionPattern.exec(result))) {
    const openingIndex = result.indexOf("(", match.index);
    let depth = 0;
    let closingIndex = -1;

    for (let index = openingIndex; index < result.length; index += 1) {
      if (result[index] === "(") depth += 1;
      else if (result[index] === ")") {
        depth -= 1;
        if (depth === 0) {
          closingIndex = index;
          break;
        }
      }
    }
    if (closingIndex < 0) break;

    const expression = result.slice(match.index, closingIndex + 1);
    const probe = doc.createElement("span");
    probe.style.color = expression;
    let replacement = "";

    if (probe.style.color) {
      (doc.body || doc.documentElement).appendChild(probe);
      const computed = doc.defaultView?.getComputedStyle(probe).color || "";
      if (computed && !PDF_UNSUPPORTED_COLOR_FUNCTION.test(computed)) {
        replacement = computed;
      }
      probe.remove();
    }

    // Canvas parsing provides a fallback for color syntaxes accepted by the
    // browser but not exposed as a resolved color through computed styles.
    if (!replacement) {
      const context = doc.createElement("canvas").getContext("2d");
      if (context) {
        context.fillStyle = expression;
        const canvasColor = context.fillStyle;
        if (
          canvasColor &&
          canvasColor !== expression &&
          !PDF_UNSUPPORTED_COLOR_FUNCTION.test(canvasColor)
        ) {
          replacement = canvasColor;
        }
      }
    }

    if (replacement) {
      result = result.slice(0, match.index) + replacement + result.slice(closingIndex + 1);
      functionPattern.lastIndex = match.index + replacement.length;
    } else {
      functionPattern.lastIndex = closingIndex + 1;
    }
  }

  return result;
}

function normalizePdfCloneColors(root: HTMLElement): void {
  const doc = root.ownerDocument;
  const elements = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))];

  elements.forEach((element) => {
    const computed = doc.defaultView?.getComputedStyle(element);
    if (!computed) return;

    // Walk computed declarations (rather than changing Tailwind styles in the
    // live UI) so colors in gradients, shadows, borders, and text are covered.
    for (let index = 0; index < computed.length; index += 1) {
      const property = computed[index];
      const value = computed.getPropertyValue(property);
      if (!PDF_UNSUPPORTED_COLOR_FUNCTION.test(value)) continue;

      const normalized = normalizePdfColorValue(value, doc);
      if (normalized !== value) element.style.setProperty(property, normalized);
    }
  });
}

export default function RefundManagementPage() {
  const now = new Date();

  // Existing filter state and behavior retained.
  const [monthFilter, setMonthFilter] = useState<any>(now.getMonth() + 1);
  const [activeTeam, setActiveTeam] = useState<number | "All">("All");
  const [yearFilter, setYearFilter] = useState(String(now.getFullYear()));
  const [pendingRefundDetails, setPendingRefundDetails] = useState<any>(null);
const [pendingRefundClient, setPendingRefundClient] = useState<any>(null);
const [isPendingRefundLoading, setIsPendingRefundLoading] = useState(false);
const [pendingRefundError, setPendingRefundError] = useState("");
  const [SelectedServiceStates, setSelectedServiceStates] =
    useState("Telangana");
const [EndDate,setEndDate]=useState()
const [ImpServiceCharge,setImpServiceCharge]=useState(0)
  const [attendanceError, setAttendanceError] = useState("");
  const [ClientAttendanceInfo,setClientAttendanceInfo]=useState<any>()
  const refundPdfRef = useRef<HTMLDivElement>(null);

const [isSendingPaymentEmail, setIsSendingPaymentEmail] =
  useState(false);

const [paymentEmailMessage, setPaymentEmailMessage] =
  useState("");
  const [isAttendanceLoading, setIsAttendanceLoading] = useState<any | null>(null);
  const [FetchedInfo, setFetchedInfo] = useState<any[]>([]);
  const [updatingRefundStatusKey, setUpdatingRefundStatusKey] = useState("");
  const [refundProcessingStatusMessages, setRefundProcessingStatusMessages] =
    useState<Record<string, { message: string; success: boolean }>>({});
  const [isChecking, setIsChecking] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [isCreatingRefund, setIsCreatingRefund] = useState(false);
const [refundCreationMessage, setRefundCreationMessage] = useState("");
  const [search, setSearch] = useState("");
  const [refundStatusFilter, setRefundStatusFilter] =
    useState<(typeof REFUND_STATUS_OPTIONS)[number]>("All");
  const [page, setPage] = useState(1);
  const [showAdvancedFilter, setShowAdvancedFilter] = useState(false);
  const [isAdvancedFilterActive, setIsAdvancedFilterActive] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [filterMessage, setFilterMessage] = useState("");
  const [showOptions, setShowOptions] = useState(false);
  const [selectedRefund, setSelectedRefund] = useState<any>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [settlementFilter, setSettlementFilter] = useState("All");
  const [ShowUpdateAttendece, SetShowUpdateAttendece] = useState(false)
      const [AttenseceInformation, setAttenseceInformation] = useState<any>()
         const [AbsentReason, setAbsentReason] = useState("")
           const [EditDate, setEditDate] = useState<any>()
     const loggedInEmail = useSelector((state: any) => state.LoggedInEmail)
     const [status, setStatus] = useState("Active");
       const [ActionStatusMessage, SetActionStatusMessage] = useState<any>("");
         const month = useSelector((state: any) => state.FilterMonth)
         const year = useSelector((state: any) => state.FilterYear)
  const RegUserInfo = useSelector((state: any) => state.AdminUsers);
  const Router = useRouter();
  const pageSize = 10;

  const getRefundProcessingStatusKey = (item: any) =>
    `${item?.ClientId ?? item?.ClienId ?? item?.Client_Id ?? item?.ClientID ?? ""}-${getDateKey(
      item?.ServiceStartDate ?? item?.SeriviceStartDate ?? item?.StartDate ?? item?.DeployDate
    )}`;

  const updateRefundProcessingStatus = async (
    item: any,
    nextStatus: RefundProcessingStatus
  ) => {
    const clientId =
      item?.ClientId ?? item?.ClienId ?? item?.Client_Id ?? item?.ClientID;
    const serviceStartDate =
      item?.ServiceStartDate ?? item?.SeriviceStartDate ?? item?.StartDate ?? item?.DeployDate;
    const key = getRefundProcessingStatusKey(item);

    if (!clientId || !serviceStartDate || !["Pending", "Completed"].includes(nextStatus)) {
      setRefundProcessingStatusMessages((current) => ({
        ...current,
        [key]: { message: "Client ID or service start date is missing.", success: false },
      }));
      return;
    }

    setUpdatingRefundStatusKey(key);
    setRefundProcessingStatusMessages((current) => {
      const updated = { ...current };
      delete updated[key];
      return updated;
    });

    try {
      const response = await axios.post("/api/Invoice/UpdateRefundProcessingStatus", {
        Client_Id: clientId,
        ServiceStartDate: serviceStartDate,
        RefundProcessingStatus: nextStatus,
      });
console.log("UpdateRefundProcessingStatus: API response", response);
      if (response?.data?.success !== true) {
        throw new Error(
          response?.data?.message || "Unable to update refund processing status."
        );
      }

      setFetchedInfo((current) =>
        current.map((record: any) => {
          const recordClientId =
            record?.ClientId ?? record?.ClienId ?? record?.Client_Id ?? record?.ClientID;
          const recordStartDate =
            record?.ServiceStartDate ?? record?.SeriviceStartDate ?? record?.StartDate ?? record?.DeployDate;
          return String(recordClientId) === String(clientId) &&
            getDateKey(recordStartDate) === getDateKey(serviceStartDate)
            ? { ...record, RefundProcessingStatus: nextStatus }
            : record;
        })
      );
      setRefundProcessingStatusMessages((current) => ({
        ...current,
        [key]: { message: "Status updated successfully.", success: true },
      }));
    } catch (error: any) {
      setRefundProcessingStatusMessages((current) => ({
        ...current,
        [key]: {
          message:
            error?.response?.data?.message ||
            error?.message ||
            "Unable to update refund processing status.",
          success: false,
        },
      }));
    } finally {
      setUpdatingRefundStatusKey("");
    }
  };

  const getTeamNumber = useCallback(
    (clientId: any) => {
      if (!Array.isArray(RegUserInfo) || !clientId) return "Not Entered";

      const patient = RegUserInfo.find(
        (user: any) =>
          user?.userType === "patient" && user?.userId === clientId
      );

      return patient?.Team != null ? Number(patient.Team) : "Not Entered";
    },
    [RegUserInfo]
  );

  const refreshRefunds = useCallback(
    async (showLoader = true) => {
      try {
        if (showLoader) setIsChecking(true);
        else setIsRefreshing(true);

        setLoadError("");

        const response: any = await GetInvoiceInfoforInvoicePage(
          monthFilter,
          yearFilter
        );
const refundRecords = Array.isArray(response)
  ? response
      .filter(
        (item: any) =>
          Number(item?.RefundAmount || 0) > 0 ||
          Boolean(item?.RefundDate) ||
          Number(item?.RefundDays || 0) > 0 ||
          (Array.isArray(item?.HACAttendeceforRefund) &&
            item.HACAttendeceforRefund.length > 0)
      )
      .map((item: any) => ({
        ...item,
        RefundProcessingStatus:
          item?.RefundProcessingStatus === "Completed" ? "Completed" : "Pending",
        TotalDue: Number(item?.TotalDue || 0),
        TotalRefund: Number(item?.TotalRefund || 0),
        FinalClientDue: Number(item?.FinalClientDue || 0),
        SettlementStatus: item?.SettlementStatus || "Settled",
      }))
  : [];

        setFetchedInfo(refundRecords);
      } catch (error) {
        console.error("Error fetching refund records:", error);
        setLoadError("Unable to load refund records. Please try again.");
      } finally {
        if (showLoader) setIsChecking(false);
        setIsRefreshing(false);
      }
    },
    [monthFilter, yearFilter]
  );

  useEffect(() => {
    if (Array.isArray(RegUserInfo) && RegUserInfo.length === 0) {
      Router.push("/");
      return;
    }

    refreshRefunds(true);
  }, [monthFilter, yearFilter, RegUserInfo, Router, refreshRefunds]);

const handleNotifyClientToPay = async () => {
  console.log("[Notify Client] Handler started");

  if (!pendingRefundClient || !pendingRefundDetails) {
    setPaymentEmailMessage("Refund details are unavailable.");
    return;
  }

  if (!loggedInEmail) {
    setPaymentEmailMessage("Your email address is unavailable.");
    return;
  }


  try {
    setIsSendingPaymentEmail(true);
    setPaymentEmailMessage("");

  const element = document.getElementById("RefundInvoice");

if (!element) {
  throw new Error("Refund invoice HTML not found.");
}

const { default: html2pdf } = await import("html2pdf.js");

const pdfBlob: Blob = await html2pdf()
  .from(element)
  .set({
    margin: 10,
    filename: `Refund-pdf`,
    html2canvas: {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      logging: false,
      backgroundColor: "#ffffff",
    },
    jsPDF: {
      unit: "mm",
      format: "a4",
      orientation: "portrait",
    },
  })
  .outputPdf("blob");

if (pdfBlob.size < 5000) {
  throw new Error("Generated PDF appears empty. Please check the PDF content.");
}

    if (!pdfBlob || pdfBlob.size === 0) {
      throw new Error("PDF generation failed.");
    }

    console.log("[Notify Client] PDF generated:", {
      size: `${(pdfBlob.size / 1024).toFixed(2)} KB`,
      type: pdfBlob.type,
    });

    // Convert PDF Blob to Base64
  const base64 = await new Promise<string>(
        (resolve, reject) => {
          const reader = new FileReader();

          reader.readAsDataURL(pdfBlob);

          reader.onloadend = () => {
            if (reader.result) {
              resolve(reader.result as string);
            } else {
              reject(
                new Error(
                  "Failed to convert PDF to Base64"
                )
              );
            }
          };

          reader.onerror = () => {
            reject(new Error("FileReader error"));
          };
        }
      );

    if (!base64) {
      throw new Error("PDF Base64 conversion failed.");
    }

    const clientName =
      pendingRefundClient.ClientName ||
      pendingRefundClient.PatientName ||
      "Client";

    const payableAmount =
      Number(pendingRefundDetails.TotalDue || 0) -
      Number(pendingRefundDetails.TotalRefund || 0);

    // Prepare email payload
    const mailPayload = {
      to: "tsiddu805@gmail.com",
      subject: `Refund Settlement - ${clientName}`,
      html: `
        <div style="font-family:Arial,sans-serif;color:#334155;padding:20px;">
          <h2 style="color:#0f766e;">Curate Health Services</h2>

          <p>Hello,</p>

          <p>
            Please find the attached Refund Settlement and
            Client Payment Summary.
          </p>

          <p><strong>Client:</strong> ${clientName}</p>

          <p>
            <strong>Amount Payable:</strong>
            ₹${payableAmount.toLocaleString("en-IN")}
          </p>

          <p>
            Regards,<br />
            Curate Health Services
          </p>
        </div>
      `,
       pdfBase64: base64.split(",")[1],
      fileName: `Refund-${clientName}.pdf`,
    };

   console.log("Email Payload:", mailPayload);

    // Send email with PDF attachment
    console.log("[Notify Client] MAIL API: Request starting");

    const response = await axios.post(
      "/api/MailSend",
      {
      to: mailPayload.to,
        subject: mailPayload.subject,
        html: mailPayload.html,
         pdfBase64: base64.split(",")[1],
      fileName: `Refund-${clientName}.pdf`,
      },
    
    );

    console.log("[Notify Client] MAIL API: Response received", {
      status: response.status,
      data: response.data,
    });

    if (!response.data?.success) {
      throw new Error(
        response.data?.error || "Email sending failed."
      );
    }

    console.log("[Notify Client] Email sent successfully.");

    setPaymentEmailMessage(
      `Email sent successfully to ${mailPayload.to}!`
    );

  } catch (error: any) {
    console.error("[Notify Client] Email error:", {
      message: error?.message,
      status: error?.response?.status,
      data: error?.response?.data,
      code: error?.code,
    });

    setPaymentEmailMessage(
      error?.response?.data?.error ||
      error?.message ||
      "Unable to send email."
    );

  } finally {
    setIsSendingPaymentEmail(false);
  }
};


const handleProcessRefundToClient = async () => {
  if (!pendingRefundClient || !pendingRefundDetails) {
    setRefundCreationMessage("Refund details are unavailable.");
    return;
  }

  const totalDue = Number(pendingRefundDetails.TotalDue || 0);
  const totalRefund = Number(pendingRefundDetails.TotalRefund || 0);

  const finalClientDue = totalDue - totalRefund;
  const refundAmount = Math.abs(finalClientDue);

  if (finalClientDue >= 0) {
    setRefundCreationMessage(
      "No refund is payable to the client."
    );
    return;
  }

  try {
    setIsCreatingRefund(true);
    setRefundCreationMessage("");
console.log("Processing refund with details:", {
      pendingRefundClient,
      pendingRefundDetails,
      reason: "Refund payable after invoice settlement",
      createdBy: loggedInEmail,
    });
    const response = await axios.post(
      "/api/Refund/CreatePendingRefundAccount",
      {
        pendingRefundClient,
        pendingRefundDetails,
        amount: pendingRefundClient.TotalRefund,
        reason: "Refund payable after invoice settlement",
        createdBy: loggedInEmail,
      }
    );

    if (response.data?.success !== true) {
      throw new Error(
        response.data?.message || "Refund creation failed."
      );
    }

    setRefundCreationMessage(
      `Refund request created successfully.`
    );

  } catch (error: any) {
    console.error("Process Refund Error:", error);

    setRefundCreationMessage(
      error?.response?.data?.message ||
      error?.message ||
      "Unable to create refund request."
    );
  } finally {
    setIsCreatingRefund(false);
  }
};

  const getAdvanceFilterData = async () => {
    if (!fromDate || !toDate) {
      setFilterMessage("Please select both From Date and To Date.");
      return;
    }

    if (new Date(fromDate) > new Date(toDate)) {
      setFilterMessage("From Date cannot be after To Date.");
      return;
    }

    try {
      setFilterMessage("Fetching refund records...");

      const response = await GetInvoiceInfoforAdvanceFilterInvoicePage(
        fromDate,
        toDate
      );

      const refundRecords = Array.isArray(response)
        ? response
            .filter(
              (item: any) =>
                Number(item?.RefundAmount || 0) > 0 ||
                Boolean(item?.RefundDate) ||
                Number(item?.RefundDays || 0) > 0 ||
                (Array.isArray(item?.HACAttendeceforRefund) &&
                  item.HACAttendeceforRefund.length > 0)
            )
            .map((item: any) => ({
              ...item,
              RefundProcessingStatus:
                item?.RefundProcessingStatus === "Completed" ? "Completed" : "Pending",
              TotalDue:
                item?.TotalDue != null ? Number(item.TotalDue) || 0 : undefined,
              TotalRefund:
                item?.TotalRefund != null
                  ? Number(item.TotalRefund) || 0
                  : undefined,
              FinalClientDue:
                item?.FinalClientDue != null
                  ? Number(item.FinalClientDue) || 0
                  : undefined,
              SettlementStatus: item?.SettlementStatus || "Not Available",
            }))
        : [];

      setFetchedInfo(refundRecords);
      setIsAdvancedFilterActive(true);
      setPage(1);
      setFilterMessage(`${refundRecords.length} refund records found.`);
      setShowAdvancedFilter(false);
    } catch (error) {
      console.error("Advanced refund filter error:", error);
      setFilterMessage("Failed to fetch refund records.");
    }
  };


const EditAttendence = async (): Promise<void> => {
  if (!AttenseceInformation?.Client_Id || !EditDate) {
    SetActionStatusMessage("Attendance information is missing");
    return;
  }

  if (!status) {
    SetActionStatusMessage("Please select a valid status");
    return;
  }

  try {
    SetActionStatusMessage("Updating attendance...");

    const payload = {
      Client_Id: AttenseceInformation.Client_Id,
      Client_Name: AttenseceInformation.Client_Name,
      HCA_Id: AttenseceInformation.HCA_Id,
      HCA_Name: AttenseceInformation.HCA_Name,
      date: EditDate,
      status,
      Reason:
        status === "Absent" || status === "Half Day"
          ? AbsentReason
          : "",
      UpdatedBy: loggedInEmail,
    };

    // 1. Update attendance in database
    const response = await axios.post(
      "/api/UpdateClientAttendanceStatus",
      payload
    );

    if (
      response.status < 200 ||
      response.status >= 300 ||
      !response.data ||
      typeof response.data !== "object" ||
      response.data.success !== true
    ) {
      SetActionStatusMessage(
        response.data?.message || "Attendance update failed"
      );
      return;
    }

    // 2. Update the selected attendance record
    const updatedRecord = {
      ...AttenseceInformation,
      dateKey: EditDate,
      AttendanceDate: EditDate,
      Status: status,
      Reason: payload.Reason,
      UpdatedBy: loggedInEmail,
      UpdatedAt: response.data.updatedAt || new Date().toISOString(),
    };

    // 3. Update local attendance array
    const rawCurrentAttendance = ClientAttendanceInfo?.ClientAttendance;
    const currentAttendance = Array.isArray(rawCurrentAttendance)
      ? rawCurrentAttendance
      : rawCurrentAttendance && typeof rawCurrentAttendance === "object"
        ? [rawCurrentAttendance]
        : [];

    const attendanceIndex = currentAttendance.findIndex(
      (item: any) =>
        getDateKey(item?.dateKey || item?.AttendanceDate) === EditDate
    );

    let updatedAttendance: any[];

    if (attendanceIndex !== -1) {
      updatedAttendance = currentAttendance.map(
        (item: any, index: number) =>
          index === attendanceIndex
            ? { ...item, ...updatedRecord }
            : item
      );
    } else {
      updatedAttendance = [...currentAttendance, updatedRecord];
    }

    // 4. Recalculate refund details using updated attendance
    const startDate = ClientAttendanceInfo?.StartDate;
    const endDate = EndDate || ClientAttendanceInfo?.EndDate;

    const totalServiceDays = getInclusiveDays(
      startDate,
      endDate
    );

    const startKey = getDateKey(startDate);
    const endKey = getDateKey(endDate);

    // Count unique Present dates
    const presentDateKeys = new Set<string>();

    updatedAttendance.forEach((attendance: any) => {
      const dateKey = getDateKey(
        attendance?.dateKey || attendance?.AttendanceDate
      );

      const attendanceStatus = String(
        attendance?.Status || ""
      ).trim().toLowerCase();

      if (
        dateKey &&
        dateKey >= startKey &&
        dateKey <= endKey &&
        attendanceStatus === "present"
      ) {
        presentDateKeys.add(dateKey);
      }
    });

    const presentDays = presentDateKeys.size;

    // Refund calculations
    const RefundDays = Math.max(
      0,
      totalServiceDays - presentDays
    );

    const serviceCharge =
      ImpServiceCharge ?? ClientAttendanceInfo?.ServiceCharge ?? 0;
    const perDayCharge = Number(
      rupeeToNumber(serviceCharge).toFixed(2)
    );

    const ServiceBill = Number(
      (presentDays * perDayCharge).toFixed(2)
    );

    const ClientRefundAmount = Number(
      (RefundDays * perDayCharge).toFixed(2)
    );

    // 5. Update attendance dashboard immediately
    const updatedClientAttendanceInfo = {
      ...ClientAttendanceInfo,
      ClientAttendance: updatedAttendance,
      PresentDays: presentDays,
      TotalServiceDays: totalServiceDays,
      RefundDays,
      ServiceBill,
      RefundAmount: ClientRefundAmount,
    };

    setClientAttendanceInfo(updatedClientAttendanceInfo);

    // Update selected record
    setAttenseceInformation(updatedRecord);

    // 6. Update matching invoice/refund record locally
    setFetchedInfo((previous: any[]) =>
      previous.map((invoice: any) => {
        const invoiceClientId =
          invoice?.ClienId ??
          invoice?.Client_Id ??
          invoice?.ClientId ??
          invoice?.ClientID;

        const invoiceStartDate =
          invoice?.SeriviceStartDate ??
          invoice?.ServiceStartDate ??
          invoice?.StartDate ??
          invoice?.DeployDate;

        const isSameClient =
          String(invoiceClientId) ===
          String(ClientAttendanceInfo?.ClientId);

        const isSameService =
          getDateKey(invoiceStartDate) ===
          getDateKey(startDate);

        if (!isSameClient || !isSameService) {
          return invoice;
        }

        const updatedInvoice = {
          ...invoice,

          // Recalculated attendance details
          PresentDays: presentDays,
          TotalServiceDays: totalServiceDays,
          RefundDays,

          // Recalculated financial details
          ServiceBill,
          RefundAmount: ClientRefundAmount,
          TotalRefund: ClientRefundAmount,
          FinalClientDue:
            Number(invoice?.TotalDue || 0) - ClientRefundAmount,
          SettlementStatus:
            Number(invoice?.TotalDue || 0) - ClientRefundAmount > 0
              ? "Client Due"
              : Number(invoice?.TotalDue || 0) - ClientRefundAmount < 0
                ? "Company Due"
                : "Settled",

          // Updated attendance records
          HACAttendeceforRefund: updatedAttendance,
        };

        return {
          ...updatedInvoice,
          RefundStatus: getRefundStatus(updatedInvoice),
        };
      })
    );

    // Also update an already-open refund details modal
    setSelectedRefund((previous: any) => {
      if (!previous) return previous;

      const previousClientId =
        previous?.ClienId ??
        previous?.Client_Id ??
        previous?.ClientId ??
        previous?.ClientID;

      const previousStartDate =
        previous?.SeriviceStartDate ??
        previous?.ServiceStartDate ??
        previous?.StartDate ??
        previous?.DeployDate;

      if (
        String(previousClientId) !==
          String(ClientAttendanceInfo?.ClientId) ||
        getDateKey(previousStartDate) !== getDateKey(startDate)
      ) {
        return previous;
      }

      const updatedRefund = {
        ...previous,
        PresentDays: presentDays,
        TotalServiceDays: totalServiceDays,
        RefundDays,
        ServiceBill,
        RefundAmount: ClientRefundAmount,
        TotalRefund: ClientRefundAmount,
        FinalClientDue:
          Number(previous?.TotalDue || 0) - ClientRefundAmount,
        SettlementStatus:
          Number(previous?.TotalDue || 0) - ClientRefundAmount > 0
            ? "Client Due"
            : Number(previous?.TotalDue || 0) - ClientRefundAmount < 0
              ? "Company Due"
              : "Settled",
        HACAttendeceforRefund: updatedAttendance,
      };

      return {
        ...updatedRefund,
        RefundStatus: getRefundStatus(updatedRefund),
      };
    });

    console.log("REFUND RECALCULATION:", {
      totalServiceDays,
      presentDays,
      RefundDays,
      perDayCharge,
      ServiceBill,
      ClientRefundAmount,
    });


    const data={
       Client_Id:AttenseceInformation.Client_Id,
      StartDate:ClientAttendanceInfo?.StartDate,
      ClientRefundAmount,
   
      RefundDays:RefundDays,
    
      
HCA_Id:AttenseceInformation.HCA_Id
    }
    const updateresponse = await axios.post("/api/RefundfromPendingrefund", {
      data,
    });
    if (
      updateresponse.status < 200 ||
      updateresponse.status >= 300 ||
      !updateresponse.data ||
      typeof updateresponse.data !== "object" ||
      updateresponse.data.success !== true
    ) {
      const refundMessage =
        typeof updateresponse.data?.message === "string"
          ? updateresponse.data.message
          : "Refund update failed";
      console.error("Refund update rejected after attendance was saved", {
        status: updateresponse.status,
      });
      SetActionStatusMessage(
        `Attendance was updated, but the refund update failed: ${refundMessage}`
      );
      return;
    }
    SetActionStatusMessage(
      "Attendance and refund calculations updated successfully"
    );

    setTimeout(() => {
      SetShowUpdateAttendece(false);
      SetActionStatusMessage("");
      setAbsentReason("");
    }, 1500);

  } catch (error: any) {
    console.error("EditAttendence Error:", error);

    const attendanceWasUpdated =
      error?.config?.url?.includes("RefundfromPendingrefund");
    SetActionStatusMessage(
      attendanceWasUpdated
        ? `Attendance was updated, but the refund update failed: ${error?.response?.data?.message || error?.message || "Please retry."}`
        : error?.response?.data?.message ||
            error?.message ||
            "Something went wrong while updating attendance"
    );
  }
};


  const refundRecords = useMemo(() => {
    return FetchedInfo.map((item: any) => {
      const clientId =
        item?.ClienId ??
        item?.Client_Id ??
        item?.ClientId ??
        item?.ClientID ??
        "";

      const serviceStartDate =
        item?.SeriviceStartDate ??
        item?.ServiceStartDate ??
        item?.StartDate ??
        item?.DeployDate ??
        "";

      const serviceAmount =
        Number(item?.RoundedTotal) ||
        Number(item?.TotalServiceAmount) ||
        Number(item?.CareTakeChare || item?.CareTakeCharge || 0) +
          Number(item?.RegistrationFee || 0);

      return {
        ...item,
        ClientId: clientId,
        ClientName: item?.ClientName || item?.name || item?.Patient || "-",
        PatientName: item?.Patient || item?.patientName || item?.name || "-",
        ServiceStartDate: serviceStartDate,
        ServiceState:
          !item?.ServiceState || item.ServiceState === "Not Provided"
            ? "Telangana"
            : item.ServiceState,
        Team: getTeamNumber(clientId),
        TotalServiceAmount: serviceAmount,
        RefundAmount: Number(item?.RefundAmount || 0),
        RefundDays: Number(item?.RefundDays || 0),
        RefundDate: item?.RefundDate || "",
        TotalDue:
          item?.TotalDue != null ? Number(item.TotalDue) || 0 : undefined,
        TotalRefund:
          item?.TotalRefund != null
            ? Number(item.TotalRefund) || 0
            : undefined,
        FinalClientDue:
          item?.FinalClientDue != null
            ? Number(item.FinalClientDue) || 0
            : undefined,
        SettlementStatus: item?.SettlementStatus || "Not Available",
        RefundProcessingStatus:
          item?.RefundProcessingStatus === "Completed" ? "Completed" : "Pending",
        HACAttendeceforRefund: Array.isArray(item?.HACAttendeceforRefund)
          ? item.HACAttendeceforRefund
          : [],
        RefundStatus: getRefundStatus(item),
      };
    });
  }, [FetchedInfo, getTeamNumber]);

  const filteredRefunds = useMemo(() => {
    let data = [...refundRecords];

    // Existing Month + Year filtering retained.
    if (
      !isAdvancedFilterActive &&
      (monthFilter !== "All" || yearFilter !== "All")
    ) {
      data = data.filter((item: any) => {
        const date = parseFlexibleDate(
          item?.ServiceStartDate ??
            item?.SeriviceStartDate ??
            item?.StartDate ??
            item?.DeployDate
        );

        if (!date) return false;

        const monthMatches =
          monthFilter === "All" ||
          date.getMonth() + 1 === Number(monthFilter);

        const yearMatches =
          yearFilter === "All" ||
          date.getFullYear() === Number(yearFilter);

        return monthMatches && yearMatches;
      });
    }

    // Settlement filter applies to both normal and advanced date results.
    if (settlementFilter !== "All") {
      data = data.filter(
        (item: any) => item.SettlementStatus === settlementFilter
      );
    }

    // Client name and client ID search.
    if (search.trim()) {
      const query = search.trim().toLowerCase();

      data = data.filter((item: any) => {
        const clientName = String(item?.ClientName || "").toLowerCase();
        const patientName = String(item?.PatientName || "").toLowerCase();
        const clientId = String(item?.ClientId || "").toLowerCase();
        const contact = String(item?.contact || "").toLowerCase();

        return (
          clientName.includes(query) ||
          patientName.includes(query) ||
          clientId.includes(query) ||
          contact.includes(query)
        );
      });
    }

    if (refundStatusFilter !== "All") {
      data = data.filter(
        (item: any) => item.RefundStatus === refundStatusFilter
      );
    }

    // Existing Service State filter retained.
    if (SelectedServiceStates !== "All") {
      data = data.filter(
        (item: any) => item.ServiceState === SelectedServiceStates
      );
    }

    // Existing Team filter retained.
    if (activeTeam !== "All") {
      data = data.filter((item: any) => item.Team === activeTeam);
    }

    return data;
  }, [
    refundRecords,
    isAdvancedFilterActive,
    monthFilter,
    yearFilter,
    search,
    refundStatusFilter,
    settlementFilter,
    SelectedServiceStates,
    activeTeam,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRefunds.length / pageSize));
  const paginatedRefunds = filteredRefunds.slice(
    (page - 1) * pageSize,
    page * pageSize
  );
  const requestedMonth = Number(month ?? monthFilter);
  const requestedYear = Number(year ?? yearFilter);
  const calendarMonth =
    Number.isInteger(requestedMonth) && requestedMonth >= 1 && requestedMonth <= 12
      ? requestedMonth
      : now.getMonth() + 1;
  const calendarYear =
    Number.isInteger(requestedYear) && requestedYear >= 1
      ? requestedYear
      : now.getFullYear();
  const NumberOfDaysInMonth = getDaysInMonth(calendarMonth, calendarYear);
  useEffect(() => {
    setPage(1);
  }, [
    search,
    refundStatusFilter,
    settlementFilter,
    SelectedServiceStates,
    activeTeam,
    monthFilter,
    yearFilter,
    isAdvancedFilterActive,
  ]);
const GetPendingRefundDetails = async (ImpInfo: any) => {
  try {
    setIsPendingRefundLoading(true);
    setPendingRefundError("");
    setPendingRefundDetails(null);
    setPendingRefundClient(ImpInfo);

    const response = await axios.post(
      "/api/Invoice/GetPendingRefundDetails",
      { data: ImpInfo }
    );

    const result = response?.data?.data;

    if (!result || typeof result !== "object") {
      throw new Error("Unable to fetch refund calculation details.");
    }

    setPendingRefundDetails(result);
  } catch (error: any) {
    console.error("Error fetching pending refund details:", error);

    setPendingRefundError(
      error?.response?.data?.message ||
      error?.message ||
      "Failed to fetch refund details."
    );
  } finally {
    setIsPendingRefundLoading(false);
  }
};
  const totalRefundAmount = filteredRefunds.reduce(
    (sum: number, item: any) => sum + Number(item.RefundAmount || 0),
    0
  );

  const pendingRefunds = filteredRefunds.filter(
    (item: any) => item.RefundStatus === "Pending Refund"
  );
  const partialRefunds = filteredRefunds.filter(
    (item: any) => item.RefundStatus === "Partially Refunded"
  );
  const completedRefunds = filteredRefunds.filter(
    (item: any) => item.RefundStatus === "Completed Refund"
  );

  // Uses recorded refund amounts for records not marked as completed.
  // No estimated or hardcoded refund amount is generated.
  const pendingRefundAmount = filteredRefunds.reduce(
    (sum: number, item: any) =>
      item.RefundStatus === "Pending Refund" ||
      item.RefundStatus === "Partially Refunded"
        ? sum + Number(item.RefundAmount || 0)
        : sum,
    0
  );

  const currentYear = new Date().getFullYear();
  const availableYears = Array.from(
    { length: 11 },
    (_, index) => currentYear - 5 + index
  );



  const resetAdvancedFilter = () => {
    setIsAdvancedFilterActive(false);
    setFromDate("");
    setToDate("");
    setFilterMessage("");
    refreshRefunds(true);
  };

const GetClientAttendance = async (item: any) => {
  setIsAttendanceLoading(item.ClientId);
  setAttendanceError("");

  try {
    const response = await axios.post(
      "/api/GetTerminalClientAttendance",
      {
        ClientId: item.ClientId,
        HCAid: item.HCAId,
        StartDate: item.SeriviceStartDate,
      }
    );

  

    const body = response?.data;
    if (
      response.status < 200 ||
      response.status >= 300 ||
      !body ||
      typeof body !== "object" ||
      body.success !== true
    ) {
      throw new Error(
        typeof body?.message === "string"
          ? body.message
          : "The attendance service returned an invalid response."
      );
    }

      const rawAttendance = body.ClientAttendance;
      const attendanceContainer =
        rawAttendance && typeof rawAttendance === "object" && !Array.isArray(rawAttendance)
          ? rawAttendance
          : {};

      // Normalize attendance into an array
      const attendanceArray = Array.isArray(rawAttendance)
        ? rawAttendance
        : Array.isArray(attendanceContainer.ClientAttendance)
          ? attendanceContainer.ClientAttendance
          : Array.isArray(attendanceContainer.attendance)
            ? attendanceContainer.attendance
            : Array.isArray(attendanceContainer.data)
              ? attendanceContainer.data
            : rawAttendance && typeof rawAttendance === "object"
              ? (rawAttendance.dateKey || rawAttendance.AttendanceDate || rawAttendance.Status)
                ? [rawAttendance]
                : []
              : [];

      const serviceEndDate =
        attendanceContainer.EndDate ?? body.EndDate ?? body.endDate ?? item.EndDate;
      const serviceCharge =
        attendanceContainer.ServiceCharge ??
        body.ServiceCharge ??
        body.serviceCharge ??
        item.ServiceCharge;
      if (!serviceEndDate || serviceCharge == null || !Number.isFinite(rupeeToNumber(serviceCharge))) {
        throw new Error("Attendance response is missing the service end date or service charge.");
      }

      const UpdatedClientData = {
        ClientAttendance: attendanceArray,
        ClientId: item.ClientId,
        EndDate: serviceEndDate,
        HCA_Id: item.HCAId,
        ServiceCharge: serviceCharge,
        StartDate: item.SeriviceStartDate,
        TimeSheetAttendence: item.TimeSheetAttendence,

        clientName: item.ClientName,
        contact: item.contact,
        hcaName: item.HCA_Name,
        location: "Manikonda",
        status: "Terminated",
      };

      setEndDate(serviceEndDate as any);
      setImpServiceCharge(rupeeToNumber(serviceCharge));
      setClientAttendanceInfo(UpdatedClientData);
      return attendanceArray;
  } catch (error) {
    console.error("Attendance API request failed", {
      status: axios.isAxiosError(error) ? error.response?.status : undefined,
      message: error instanceof Error ? error.message : "Unknown error",
    });
    setAttendanceError(
      axios.isAxiosError(error)
        ? error.response?.data?.message || "Unable to load attendance. Please try again."
        : error instanceof Error
          ? error.message
          : "Unable to load attendance. Please try again."
    );
    return [];
  } finally {
    setIsAttendanceLoading(null);
  }
};

  const handleDashboardNavigation = () => Router.push("/SubAccountings");

  if (isChecking) return <LoadingData />;

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f8fafc] px-3 py-4 text-[#1e293b] sm:px-5 sm:py-6 lg:px-7">
      {ClientAttendanceInfo && (
        <div className="fixed inset-0 z-50 bg-[rgba(0,0,0,0.50)] flex items-center justify-center p-2 md:p-4">
          <div className="bg-[#ffffff] w-full sm:w-[90vw] md:w-[80vw] lg:w-[60vw] h-[85vh] sm:h-[82vh] md:h-[80vh] lg:h-[76vh] max-w-4xl rounded-xl shadow-xl overflow-hidden flex flex-col">
      
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl flex items-center justify-center shadow">
                  <img
                    src="/Icons/Curate-logo.png"
                    alt="Company Logo"
                    className="h-6 w-6 object-contain"
                  />
                </div>
      
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#ff1493] font-semibold">
                    {
                      ClientAttendanceInfo?.clientName ||
                      "Client Attendance"}
                  </p>
      
                  <h2 className="text-lg md:text-xl font-bold text-[#1e293b]">
                    Client Attendance Dashboard
                  </h2>
      
                 
                </div>
              </div>
      
              <button
                onClick={() => {setClientAttendanceInfo(null)}}
                className="p-2 bg-[#e5e7eb] text-[#374151] rounded-md hover:bg-[#d1d5db] transition"
              >
                <Minimize2 size={16} />
              </button>
            </div>
      
            {/* Calendar */}
            <div className="flex-1 p-2 md:p-3 min-h-0">
              <div className="grid grid-cols-7 gap-2 h-full">
                {Array.from(
                  { length: NumberOfDaysInMonth },
                  (_, i) => {
      
                    const dateKey = `${calendarYear}-${String(calendarMonth).padStart(2, "0")}-${String(
                      i + 1
                    ).padStart(2, "0")}`;
      
                    // Find Client Attendance
                  const attendanceList = Array.isArray(
  ClientAttendanceInfo?.ClientAttendance
)
  ? ClientAttendanceInfo.ClientAttendance
  : [];

const attendanceRecord =
  attendanceList.find((item: any) => {
    const itemDate = String(
      item?.dateKey || item?.AttendanceDate || ""
    ).split("T")[0];

    return itemDate === dateKey;
  }) || null;
      console.log("Check Attendance Record",attendanceRecord)
                    // Client Information
                    const clientName =
                      attendanceRecord?.
      Client_Name
       ?? "";
      
                    const UpdatedUser =
                      attendanceRecord?.UpdatedBy ?? "";
      
                    const attendanceAbsentReason =
                      attendanceRecord?.Reason ?? "";
      
                    // Attendance Status
                    let AttendecStatus = "-";
      
                    if (attendanceRecord) {
                      const status = String(
                        attendanceRecord?.Status || ""
                      ).trim().toLowerCase();
      
                    if (status === "present") {
  AttendecStatus = "P";
} else if (status === "absent") {
  AttendecStatus = "A";
} else if (status === "half day") {
  AttendecStatus = "HP";
}
                    }
           const today = new Date();
                        const currentDateObj = new Date(calendarYear, calendarMonth - 1, i + 1);
                        const isFuture = currentDateObj > today;
                    return (
                      <div
                        key={dateKey}
                        className="rounded-lg border border-[#e5e7eb] bg-[#ffffff] shadow-sm flex flex-col items-center justify-center p-1"
                      >
                        <span className="text-[10px] font-semibold text-[#6b7280] uppercase">
                          Day {i + 1}
                        </span>
      
                        {AttendecStatus === "-" ? (
                          <>
                            <div className="rounded-full bg-[#f3f4f6] flex items-center justify-center mt-1">
                              <span className="text-[8px] w-fit font-semibold px-2 py-1 rounded bg-[#d1d5db] text-[#6b7280]">
                                Not Marked
                              </span>
                            </div>
                          </>
                        ) : (
                          <>
                            <DayBadge status={AttendecStatus} />
      
                            {clientName && (
                              <span className="text-[8px] text-center leading-tight px-1 line-clamp-2">
                                {clientName}
                              </span>
                            )}
      
                            {UpdatedUser && (
                              <div className="relative group mt-1">
                                <div className="p-[2px] rounded-full bg-[#f3f4f6] hover:bg-[#e5e7eb] cursor-pointer">
                                  <Info className="w-3 h-3 text-[#6b7280]" />
                                </div>
      
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block bg-[#111827] text-[#ffffff] text-[10px] px-2 py-2 rounded whitespace-nowrap z-50">
                                  <div>
                                    Marked by: {UpdatedUser}
                                  </div>
      
                                  {attendanceAbsentReason &&
                                    AttendecStatus !== "P" && (
                                      <div className="mt-1 border-t border-[#374151] pt-1">
                                        Reason: {attendanceAbsentReason}
                                      </div>
                                    )}
      
                                  <div className="mt-1">
                                    Client: {clientName}
                                  </div>
                                  
                                </div>
                               <span
                          onClick={() => {
                                if (isFuture) return;
                                SetShowUpdateAttendece(true);
                                setEditDate(dateKey);
                                setStatus(attendanceRecord?.Status || "");
                                setAbsentReason(attendanceRecord?.Reason || "");
                                setAttenseceInformation(attendanceRecord)
                              }}
                              className={`text-[8px] px-2 py-[2px] rounded-full mt-1 cursor-pointer ${isFuture 
                                  ? "bg-[#f3f4f6] text-[#d1d5db] cursor-not-allowed"
                                  : "bg-[#334155] text-[#ffffff] hover:bg-[#1e293b]"
                                }`}
                            >
                              Edit
                            </span>
                               {ShowUpdateAttendece && (
                                            <div className="fixed inset-0 z-50 flex items-center justify-center ">
                                              <div className="w-full max-w-sm  bg-[#ffffff] shadow-md">
                                                <div className="flex items-center justify-between border-b border-[#e5e7eb] px-2 py-3">
                                                  <p className="text-base font-semibold text-[#1f2937]">
                                                    Edit Attendance{EditDate}
                                                  </p>
                            
                                                  <button
                                                    onClick={() => SetShowUpdateAttendece(!ShowUpdateAttendece)}
                                                    className="flex justify-end cursor-pointer rounded-md p-2 text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#000000]"
                                                  >
                                                    <X size={14} />
                                                  </button>
                                                </div>
                            
                                                <div className="px-5 py-4">
                                                  <label className="mb-2 block text-sm font-medium text-[#4b5563]">
                                                    Attendance Status{EditDate}
                                                  </label>
                            
                                                  <select
                                                    value={status}
                                                    onChange={(e) => setStatus(e.target.value as any)}
                                                    className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                                                  >
                                                    <option value="">Choose Attendance</option>
                                                    <option value="Present">Present</option>
                                                    <option value="Half Day">Half Day</option>
                                                    <option value="Absent">Absent</option>
                                                  </select>
                                                </div>
                            
                                                {/* {(status === "Absent" || status === "Half Day") && (
                                                  <div className="mt-3 px-5">
                                                    <label className="mb-2 block text-sm font-medium text-[#4b5563]">
                                                      Enter Reason for {status}
                                                    </label>
                            
                                                    <input
                                                      type="text"
                                                      placeholder="Enter reason..."
                                                      value={AbsentReason}
                                                      onChange={(e) => setAbsentReason(e.target.value)}
                                                      className="w-full rounded-lg border border-[#d1d5db] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                                                    />
                                                  </div>
                                                )} */}
                            
                                                {/* {EditDate !== new Date().toISOString().split("T")[0] && (
                                          <div className="flex flex-col border-b px-5 py-3">
                                            <label className="text-xs font-semibold text-[#1f2937]">
                                              Reason for Attendance Edit
                                            </label>
                            
                                            <input
                                              type="text"
                                              value={AttendeceEditReason}
                                              placeholder="Enter Here....."
                                              onChange={(e: any) => SetAttendeceEditReason(e.target.value)}
                                              className="mt-2 rounded-lg border border-[#d1d5db] px-3 py-2 text-sm focus:border-[#000000] focus:outline-none"
                                            />
                                          </div>
                                        )} */}
                            
                                                <div>
                                                  {ActionStatusMessage && (
                                                    <p
                                                      className={`mt-2 text-sm font-medium px-1 py-2 text-xs text-center rounded-lg ${ActionStatusMessage?.includes("success") ||
                                                          ActionStatusMessage?.includes("✅")
                                                          ? "text-[#15803d]"
                                                          : "text-[#b91c1c]"
                                                        }`}
                                                    >
                                                      {ActionStatusMessage}
                                                    </p>
                                                  )}
                            
                                                  <div className="flex w-full justify-end gap-2 border-t border-[#e5e7eb] px-5 py-3">
                                                    <button
                                                      onClick={() => SetShowUpdateAttendece(!ShowUpdateAttendece)}
                                                      className="rounded-lg px-4 py-2 text-sm text-[#4b5563] hover:bg-[#f3f4f6]"
                                                    >
                                                      Cancel
                                                    </button>
                            
                                                    <button
                                                      className="rounded-lg bg-[#000000] px-5 py-2 text-sm font-medium text-[#ffffff] hover:bg-[#1f2937]"
                                                      onClick={EditAttendence }
                                                    >
                                                      Save
                                                    </button>
                                                  </div>
                                                </div>
                                              </div>
                                            </div>
                                          )}
                              </div>
      
                              
                            )}
                          </>
                        )}
                      </div>
                      
                    );
                  }
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="mx-auto w-full max-w-[1600px] space-y-4 sm:space-y-5">
        {/* Header */}
        <header className="flex flex-col gap-4 rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowOptions((value) => !value)}
                className="rounded-xl p-2 text-[#64748b] transition hover:bg-[#f1f5f9] hover:text-[#1e293b]"
                aria-label="Open navigation"
              >
                <List size={22} />
              </button>

              {showOptions && (
                <div className="absolute left-0 top-12 z-30 w-48 rounded-xl border border-[#e2e8f0] bg-[#ffffff] p-2 shadow-xl">
                  {[
                    ["Call Enquiry", () => Router.push("/AdminPage")],
                    ["HCP List", () => Router.push("/AdminPage")],
                    ["Deployment", () => Router.push("/AdminPage")],
                    ["Invoice", () => Router.push("/Invoices")],
                    ["PDR", () => Router.push("/PDRView")],
                    ["Payments", () => Router.push("/PaymentsInfo")],
                  ].map(([label, action]: any) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => {
                        action();
                        setShowOptions(false);
                      }}
                      className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#475569] hover:bg-[#f8fafc] hover:text-[#0f766e]"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <img
              src="Icons/UpdateCurateLogo.png"
              alt="Curate Health Services"
              className="h-9 w-auto shrink-0 object-contain sm:h-11"
            />

            <div className="min-w-0">
              <h1 className="text-lg font-bold tracking-tight text-[#0f172a] sm:text-xl">
                Refund Management
              </h1>
              <p className="mt-0.5 text-xs text-[#64748b]">
                Review, track and manage client refunds
              </p>
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center">
            {/* Existing Team filter */}
            <button onClick={() => Router.push("/PendingProceedRefund")}>Try</button>
            <div className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-xl bg-[#f1f5f9] p-1 lg:max-w-[min(70vw,720px)]">
              <button
                type="button"
                onClick={() => setActiveTeam("All")}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  activeTeam === "All"
                    ? "bg-[#ffffff] text-[#0f766e] shadow-sm"
                    : "text-[#64748b] hover:text-[#1e293b]"
                }`}
              >
                All Teams
              </button>
              {teams.map((team: any) => (
                <button
                  key={team}
                  type="button"
                  onClick={() => setActiveTeam(team)}
                  className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    activeTeam === team
                      ? "bg-[#ffffff] text-[#0f766e] shadow-sm"
                      : "text-[#64748b] hover:text-[#1e293b]"
                  }`}
                >
                  Team {team}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleDashboardNavigation}
              className="w-full shrink-0 rounded-xl bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-[#ffffff] shadow-sm transition hover:bg-[#115e59] lg:w-auto"
            >
              Dashboard
            </button>
          </div>
        </header>

        {/* Preserved Service State, Month and Year filters */}
        <section className="flex flex-col gap-3 rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-4 shadow-sm xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#1e293b]">
              Refund overview
            </h2>
            <p className="mt-1 text-xs text-[#64748b]">
              Filter refund records by service location, team and service period.
            </p>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:flex xl:flex-wrap xl:items-center">
            <label className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#ffffff] px-3 py-2">
              <MapPin size={15} className="shrink-0 text-[#94a3b8]" />
              <span className="text-xs text-[#64748b]">Service State</span>
              <select
                value={SelectedServiceStates}
                onChange={(event) =>
                  setSelectedServiceStates(event.target.value)
                }
                className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-[#334155] outline-none"
              >
                <option value="All">All States</option>
                {IndianStates.map((state: string) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </label>

            {!isAdvancedFilterActive && (
              <>
                <label className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#ffffff] px-3 py-2">
                  <CalendarDays size={15} className="shrink-0 text-[#94a3b8]" />
                  <span className="text-xs text-[#64748b]">Month</span>
                  <select
                    value={monthFilter}
                    onChange={(event) => setMonthFilter(event.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-[#334155] outline-none"
                  >
                    <option value="All">All Months</option>
                    {Array.from({ length: 12 }, (_, index) => (
                      <option key={index + 1} value={index + 1}>
                        {new Date(0, index).toLocaleString("en", {
                          month: "long",
                        })}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-[#ffffff] px-3 py-2">
                  <CalendarDays size={15} className="shrink-0 text-[#94a3b8]" />
                  <span className="text-xs text-[#64748b]">Year</span>
                  <select
                    value={yearFilter}
                    onChange={(event) => setYearFilter(event.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-[#334155] outline-none"
                  >
                    <option value="All">All Years</option>
                    {availableYears.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setFilterMessage("");
                setShowAdvancedFilter(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e2e8f0] px-3 py-2 text-xs font-semibold text-[#475569] transition hover:border-[#5eead4] hover:bg-[#f0fdfa] hover:text-[#0f766e]"
            >
              <CalendarDays size={15} />
              Date range
            </button>

            {isAdvancedFilterActive && (
              <button
                type="button"
                onClick={resetAdvancedFilter}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#fecdd3] px-3 py-2 text-xs font-semibold text-[#e11d48] transition hover:bg-[#fff1f2]"
              >
                <RotateCcw size={14} />
                Reset dates
              </button>
            )}
          </div>
        </section>

        {/* KPI cards */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <KpiCard
            title="Total Refund Amount"
            value={formatCurrency(totalRefundAmount)}
            helper="Recorded refund value"
            icon={<Wallet size={19} />}
            tone="teal"
          />
          <KpiCard
            title="Total Refund Records"
            value={filteredRefunds.length}
            helper="Matching current filters"
            icon={<Users size={19} />}
            tone="blue"
          />
         
        </section>

        {/* Search and status controls */}
        <section className="space-y-3 rounded-2xl border border-[#e2e8f0] bg-[#ffffff] p-4 shadow-sm">
          <div className="flex min-w-0 flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="relative w-full xl:max-w-md">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search client name or client ID..."
                className="w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-[#94a3b8] focus:border-[#14b8a6] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#ccfbf1]"
              />
            </div>

         <div className="flex flex-wrap items-center gap-2">
  {[
    { label: "All Settlements", value: "All" },
    { label: "Client Due", value: "Client Due" },
    { label: "Company Due", value: "Company Due" },
   
  ].map((item) => (
    <button
      key={item.value}
      type="button"
      onClick={() => setSettlementFilter(item.value)}
      className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
        settlementFilter === item.value
          ? "border-[#2563eb] bg-[#2563eb] text-[#ffffff] shadow-md shadow-[#dbeafe]"
          : "border-[#e2e8f0] bg-[#ffffff] text-[#475569] hover:border-[#93c5fd] hover:bg-[#eff6ff] hover:text-[#2563eb]"
      }`}
    >
      {item.label}
    </button>
  ))}
</div>
          </div>

          
        </section>

        {/* Refund table */}
        <section className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-[#ffffff] shadow-sm">
          <div className="flex flex-col gap-2 border-b border-[#e2e8f0] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#0f172a]">
                Refund records
              </h2>
              <p className="mt-1 text-xs text-[#64748b]">
                Client service and refund details
              </p>
            </div>
            <span className="w-fit rounded-full bg-[#f1f5f9] px-3 py-1 text-xs font-semibold text-[#475569]">
              {filteredRefunds.length} records
            </span>
          </div>

          {loadError && (
            <div className="m-4 flex flex-col gap-3 rounded-xl border border-[#fecdd3] bg-[#fff1f2] p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-[#be123c]">{loadError}</p>
              <button
                type="button"
                onClick={() => refreshRefunds(true)}
                className="rounded-lg bg-[#e11d48] px-3 py-2 text-xs font-semibold text-[#ffffff] hover:bg-[#be123c]"
              >
                Try again
              </button>
            </div>
          )}

          {filteredRefunds.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No Refund Records Found"
                description="No refund records match the selected filters. Try changing the search or filters."
              />
            </div>
          ) : (
            <>
              {/* Desktop/tablet table */}
              <div className="hidden w-full overflow-x-auto xl:block">
                <table className="w-full min-w-[1350px] border-collapse text-left">
                  <thead className="sticky top-0 bg-[#0d9488]">
                    <tr className="border-b border-[#e2e8f0] text-[11px] uppercase tracking-wide text-[#ffffff]">
                      <th className="px-4 py-3 font-semibold">Client</th>
                     
                      <th className="px-3 py-3 font-semibold">Service Start</th>
                      <th className="px-3 py-3 font-semibold">Service State</th>
                      <th className="px-3 py-3 font-semibold">Team</th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Service Amount
                      </th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Refund Days
                      </th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Refund Amount
                      </th>
                      <th className="px-3 py-3 font-semibold">Settlement</th>
                      <th className="px-3 py-3 font-semibold">Updated Status</th>
                      <th className="px-3 py-3 font-semibold">Refund Date</th>
                      <th className="px-3 py-3 text-center font-semibold">
                        Attendance
                      </th>
                      <th className="px-4 py-3 text-center font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1f5f9]">
                    {paginatedRefunds.map((item: any, index: number) => (
                      <tr
                        key={`${item.ClientId}-${item.ServiceStartDate}-${index}`}
                        className="transition hover:bg-[rgba(248,250,252,0.80)]"
                      >
                        <td className="max-w-[210px] px-4 py-3">
                          <p className="truncate text-xs font-semibold text-[#1e293b]">
                            {item.ClientName || "-"}
                          </p>
                          <p className="mt-1 truncate text-[10px] text-[#94a3b8]">
                            {item.PatientName || "-"}
                          </p>
                        </td>
                    
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-[#475569]">
                          {formatDate(item.ServiceStartDate)}
                        </td>
                        <td className="px-3 py-3 text-xs text-[#475569]">
                          {item.ServiceState || "-"}
                        </td>
                        <td className="px-3 py-3">
                          <span className="rounded-full bg-[#f1f5f9] px-2.5 py-1 text-[10px] font-semibold text-[#475569]">
                            {item.Team === "Not Entered"
                              ? item.Team
                              : `Team ${item.Team}`}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right text-xs font-medium text-[#334155]">
                          {formatCurrency(item.TotalServiceAmount)}
                        </td>
                        <td className="px-3 py-3 text-right text-xs text-[#475569]">
                          {item.RefundDays || 0}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-right text-xs font-bold text-[#0f766e]">
                          {formatCurrency(item.RefundAmount)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                              item.SettlementStatus === "Client Due"
                                ? "border-[#fde68a] bg-[#fffbeb] text-[#b45309]"
                                : item.SettlementStatus === "Company Due"
                                  ? "border-[#fecdd3] bg-[#fff1f2] text-[#be123c]"
                                  : item.SettlementStatus === "Settled"
                                    ? "border-[#a7f3d0] bg-[#ecfdf5] text-[#047857]"
                                    : "border-[#e2e8f0] bg-[#f8fafc] text-[#64748b]"
                            }`}
                          >
                            {item.SettlementStatus || "Not Available"}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          {(() => {
                            const statusKey = getRefundProcessingStatusKey(item);
                            const isUpdating = updatingRefundStatusKey === statusKey;
                            const processingStatus: RefundProcessingStatus =
                              item.RefundProcessingStatus === "Completed" ? "Completed" : "Pending";
                            const message = refundProcessingStatusMessages[statusKey];
                            return (
                              <div className="min-w-[150px]">
                                <div className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${
                                  processingStatus === "Completed"
                                    ? "border-[#a7f3d0] bg-[#ecfdf5] text-[#047857]"
                                    : "border-[#fde68a] bg-[#fffbeb] text-[#b45309]"
                                }`}>
                                  <span className="text-[10px] font-semibold">{processingStatus}</span>
                                  <select
                                    aria-label={`Refund processing status for ${item.ClientName || item.ClientId}`}
                                    value={processingStatus}
                                    disabled={isUpdating}
                                    onChange={(event) =>
                                      updateRefundProcessingStatus(item, event.target.value as RefundProcessingStatus)
                                    }
                                    className="max-w-[84px] cursor-pointer bg-transparent text-[10px] font-semibold outline-none disabled:cursor-not-allowed"
                                  >
                                    <option value="Pending">Pending</option>
                                    <option value="Completed">Completed</option>
                                  </select>
                                  {isUpdating && <RefreshCw size={12} className="animate-spin" />}
                                </div>
                                {message && (
                                  <p className={`mt-1 text-[10px] ${message.success ? "text-[#047857]" : "text-[#be123c]"}`}>
                                    {message.message}
                                  </p>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-xs text-[#475569]">
                          {formatDate(item.RefundDate)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => GetClientAttendance(item)}
                            disabled={isAttendanceLoading===item.ClientId}
                            aria-busy={isAttendanceLoading===item.ClientId}
                            className="group inline-flex items-center justify-center gap-2 rounded-lg border border-[#99f6e4] bg-gradient-to-r from-[#f0fdfa] to-[#ecfeff] px-3 py-2 text-xs font-semibold text-[#115e59] shadow-sm transition-all duration-200 ease-in-out hover:border-[#14b8a6] hover:from-[#0f766e] hover:to-[#115e59] hover:text-[#ffffff] hover:shadow-md active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#2dd4bf] focus:ring-offset-2"
                          >
                            {isAttendanceLoading===item.ClientId ? (
                              <RefreshCw size={15} className="animate-spin" />
                            ) : (
                              <Eye
                                size={15}
                                className="transition-transform duration-200 group-hover:scale-110"
                              />
                            )}
                            {isAttendanceLoading===item.ClientId ? "Loading..." : "Preview"}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedRefund(item);
                                setShowDetails(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#e2e8f0] px-2.5 py-2 text-[11px] font-semibold text-[#475569] transition hover:border-[#cbd5e1] hover:bg-[#f8fafc]"
                            >
                              <Eye size={13} />
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                               GetPendingRefundDetails(item)
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0f766e] px-3 py-2 text-[11px] font-semibold text-[#ffffff] transition hover:bg-[#115e59]"
                            >
                              Proceed
                              <ArrowUpRight size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile and tablet cards */}
              <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 xl:hidden">
                {paginatedRefunds.map((item: any, index: number) => (
                  <article
                    key={`${item.ClientId}-${item.ServiceStartDate}-${index}`}
                    className="min-w-0 rounded-xl border border-[#e2e8f0] bg-[#ffffff] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-bold text-[#0f172a]">
                          {item.ClientName || "-"}
                        </h3>
                        <p className="mt-1 break-all font-mono text-[10px] text-[#94a3b8]">
                          {item.ClientId || "-"}
                        </p>
                        <p className="mt-1 text-xs text-[#64748b]">
                          {item.PatientName || "-"}
                        </p>
                      </div>
                      <StatusBadge status={item.RefundStatus} />
                    </div>

                    {(() => {
                      const statusKey = getRefundProcessingStatusKey(item);
                      const isUpdating = updatingRefundStatusKey === statusKey;
                      const processingStatus: RefundProcessingStatus =
                        item.RefundProcessingStatus === "Completed" ? "Completed" : "Pending";
                      const message = refundProcessingStatusMessages[statusKey];
                      return (
                        <div className="mt-3">
                          <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-[#64748b]">
                            Updated Status
                          </label>
                          <div className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 ${
                            processingStatus === "Completed"
                              ? "border-[#a7f3d0] bg-[#ecfdf5] text-[#047857]"
                              : "border-[#fde68a] bg-[#fffbeb] text-[#b45309]"
                          }`}>
                            <span className="text-xs font-semibold">{processingStatus}</span>
                            <select
                              aria-label={`Refund processing status for ${item.ClientName || item.ClientId}`}
                              value={processingStatus}
                              disabled={isUpdating}
                              onChange={(event) =>
                                updateRefundProcessingStatus(item, event.target.value as RefundProcessingStatus)
                              }
                              className="rounded-lg border border-current bg-[#ffffff] px-2 py-1 text-xs font-semibold outline-none disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Completed">Completed</option>
                            </select>
                            {isUpdating && <RefreshCw size={14} className="animate-spin" />}
                          </div>
                          {message && (
                            <p className={`mt-1 text-[11px] ${message.success ? "text-[#047857]" : "text-[#be123c]"}`}>
                              {message.message}
                            </p>
                          )}
                        </div>
                      );
                    })()}

                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f8fafc] p-3 sm:grid-cols-3">
                      <div>
                        <p className="text-[10px] text-[#94a3b8]">
                          Service start
                        </p>
                        <p className="mt-1 text-xs font-semibold text-[#334155]">
                          {formatDate(item.ServiceStartDate)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#94a3b8]">
                          Service state
                        </p>
                        <p className="mt-1 text-xs font-semibold text-[#334155]">
                          {item.ServiceState || "-"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#94a3b8]">Team</p>
                        <p className="mt-1 text-xs font-semibold text-[#334155]">
                          {item.Team === "Not Entered"
                            ? item.Team
                            : `Team ${item.Team}`}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#94a3b8]">
                          Service amount
                        </p>
                        <p className="mt-1 text-xs font-semibold text-[#334155]">
                          {formatCurrency(item.TotalServiceAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#94a3b8]">Refund days</p>
                        <p className="mt-1 text-xs font-semibold text-[#334155]">
                          {item.RefundDays || 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#94a3b8]">
                          Refund amount
                        </p>
                        <p className="mt-1 text-xs font-bold text-[#0f766e]">
                          {formatCurrency(item.RefundAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#94a3b8]">
                          Settlement
                        </p>
                        <p className={`mt-1 text-xs font-semibold ${
                          item.SettlementStatus === "Client Due"
                            ? "text-[#b45309]"
                            : item.SettlementStatus === "Company Due"
                              ? "text-[#be123c]"
                              : item.SettlementStatus === "Settled"
                                ? "text-[#047857]"
                                : "text-[#64748b]"
                        }`}>
                          {item.SettlementStatus || "Not Available"}
                        </p>
                      </div>
                      <div className="col-span-2 sm:col-span-3">
                        <p className="text-[10px] text-[#94a3b8]">Refund date</p>
                        <p className="mt-1 text-xs font-semibold text-[#334155]">
                          {formatDate(item.RefundDate)}
                        </p>
                      </div>
                      <div className="col-span-2 flex items-center justify-between sm:col-span-3">
                        <p className="text-[10px] text-[#94a3b8]">Attendance</p>
                        <button
                          type="button"
                          onClick={() => GetClientAttendance(item)}
                          disabled={isAttendanceLoading}
                          aria-busy={isAttendanceLoading}
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#99f6e4] bg-[#f0fdfa] px-3 py-2 text-xs font-semibold text-[#115e59] transition hover:border-[#14b8a6] hover:bg-[#0f766e] hover:text-[#ffffff] focus:outline-none focus:ring-2 focus:ring-[#2dd4bf] focus:ring-offset-2"
                        >
                          {isAttendanceLoading ? (
                            <RefreshCw size={14} className="animate-spin" />
                          ) : (
                            <Eye size={14} />
                          )}
                          {isAttendanceLoading ? "Loading..." : "Preview"}
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRefund(item);
                          setShowDetails(true);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-[#e2e8f0] px-3 py-2.5 text-xs font-semibold text-[#475569] hover:bg-[#f8fafc]"
                      >
                        <Eye size={14} />
                        View details
                      </button>
                    <button
                              type="button"
                              onClick={() =>
                               GetPendingRefundDetails(item)
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0f766e] px-3 py-2 text-[11px] font-semibold text-[#ffffff] transition hover:bg-[#115e59]"
                            >
                              Proceed
                              <ArrowUpRight size={13} />
                            </button>
                    </div>
                  </article>
                ))}
              </div>

              {/* Pagination */}
              <div className="flex flex-col gap-3 border-t border-[#e2e8f0] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#64748b]">
                  Page {page} of {totalPages}
                  <span className="mx-2 text-[#cbd5e1]">•</span>
                  {filteredRefunds.length} total records
                </p>
                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#e2e8f0] px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
                  >
                    <ChevronLeft size={14} />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() =>
                      setPage((current) => Math.min(totalPages, current + 1))
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#e2e8f0] px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-40 sm:flex-none"
                  >
                    Next
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Advanced date filter */}
      {showAdvancedFilter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[rgba(2,6,23,0.40)] p-3 backdrop-blur-[2px] sm:p-5">
          <div className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-[#ffffff] p-4 shadow-2xl sm:max-h-[calc(100dvh-2.5rem)] sm:p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0f172a]">
                  Filter by service date
                </h3>
                <p className="mt-1 text-xs text-[#64748b]">
                  Select a date range to retrieve refund records.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdvancedFilter(false)}
                className="rounded-lg p-2 text-[#94a3b8] hover:bg-[#f1f5f9] hover:text-[#334155]"
                aria-label="Close date filter"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#475569]">
                  From date
                </span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(event) => setFromDate(event.target.value)}
                  className="w-full rounded-xl border border-[#e2e8f0] px-3 py-2.5 text-sm outline-none focus:border-[#14b8a6] focus:ring-2 focus:ring-[#ccfbf1]"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#475569]">
                  To date
                </span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(event) => setToDate(event.target.value)}
                  className="w-full rounded-xl border border-[#e2e8f0] px-3 py-2.5 text-sm outline-none focus:border-[#14b8a6] focus:ring-2 focus:ring-[#ccfbf1]"
                />
              </label>
              {filterMessage && (
                <p className="rounded-lg bg-[#f8fafc] px-3 py-2 text-xs text-[#475569]">
                  {filterMessage}
                </p>
              )}
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setFromDate("");
                  setToDate("");
                  setFilterMessage("");
                }}
                className="rounded-xl border border-[#e2e8f0] px-4 py-2.5 text-xs font-semibold text-[#475569] hover:bg-[#f8fafc]"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={getAdvanceFilterData}
                className="rounded-xl bg-[#0f766e] px-4 py-2.5 text-xs font-semibold text-[#ffffff] hover:bg-[#115e59]"
              >
                Apply filter
              </button>
            </div>
          </div>
        </div>
      )}

  
{pendingRefundClient && (
  <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(2,6,23,0.60)] p-3 backdrop-blur-md sm:p-5" >

    <div id="RefundInvoice" className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-[rgba(255,255,255,0.20)] bg-[#ffffff] shadow-2xl">

      {/* Top accent */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#14b8a6] via-[#06b6d4] to-[#2563eb]" />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#f1f5f9] px-5 py-5 sm:px-7">

        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#f1f5f9] bg-[#ffffff] p-2 shadow-sm">
            <img
              src="/Icons/Curate-logoq.png"
              alt="Curate Company Logo"
              className="h-full w-full object-contain"
            />
          </div>

          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0d9488]">
              Curate Health Services
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-[#0f172a]">
              Refund Settlement
            </h2>
            <p className="mt-0.5 text-xs text-[#64748b]">
              Client financial adjustment summary
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setPendingRefundClient(null);
            setPendingRefundDetails(null);
            setPendingRefundError("");
          }}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#e2e8f0] text-[#64748b] transition hover:border-[#fecdd3] hover:bg-[#fff1f2] hover:text-[#e11d48]"
        >
          <X size={18} />
        </button>
      </div>

      {/* Client information */}
      <div className="px-5 pt-5 sm:px-7">
        <div className="flex items-center justify-between rounded-2xl bg-[#f8fafc] px-4 py-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94a3b8]">
              Client
            </p>
            <p className="mt-1 text-sm font-bold text-[#1e293b]">
              {pendingRefundClient?.ClientName ||
                pendingRefundClient?.PatientName ||
                pendingRefundClient?.name ||
                "Client"}
            </p>
          </div>

      
        </div>
      </div>

      {/* Content */}
      <div className="max-h-[65vh] overflow-y-auto px-5 py-5 sm:px-7">

        {isPendingRefundLoading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <RefreshCw size={30} className="animate-spin text-[#0d9488]" />
            <p className="mt-4 text-sm font-semibold text-[#334155]">
              Calculating refund details...
            </p>
            <p className="mt-1 text-xs text-[#94a3b8]">
              Fetching client invoice and payment information
            </p>
          </div>
        ) : pendingRefundError ? (
          <div className="rounded-2xl border border-[#fecdd3] bg-[#fff1f2] p-5 text-center">
            <AlertCircle size={28} className="mx-auto text-[#f43f5e]" />
            <p className="mt-3 text-sm font-semibold text-[#be123c]">
              Unable to calculate refund
            </p>
            <p className="mt-1 text-xs text-[#e11d48]">
              {pendingRefundError}
            </p>
          </div>
        ) : pendingRefundDetails ? (
          (() => {
            const totalDue =
              Number(pendingRefundDetails.TotalDue) || 0;

            const totalRefund =
              Number(pendingRefundDetails.TotalRefund) || 0;

            const finalClientDue = totalDue - totalRefund;

            return (
              <div className="space-y-5">

                {/* Financial breakdown */}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#1e293b]">
                      Financial Breakdown
                    </h3>
                    <span className="rounded-full bg-[#f0fdfa] px-3 py-1 text-[10px] font-bold text-[#0f766e]">
                      {pendingRefundDetails.TotalInvoices || 0} INVOICES
                    </span>
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-[#e2e8f0]">

                    <div className="flex items-center justify-between border-b border-[#f1f5f9] px-4 py-4">
                      <div>
                        <p className="text-xs font-medium text-[#64748b]">
                          Total Invoice Amount
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#94a3b8]">
                          Combined invoice value
                        </p>
                      </div>
                      <p className="text-sm font-bold text-[#1e293b]">
                        {formatCurrency(pendingRefundDetails.TotalClientAmount)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-b border-[#f1f5f9] px-4 py-4">
                      <div>
                        <p className="text-xs font-medium text-[#64748b]">
                          Total Amount Paid
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#94a3b8]">
                          Payments received
                        </p>
                      </div>
                      <p className="text-sm font-bold text-[#059669]">
                        {formatCurrency(pendingRefundDetails.TotalPaid)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-b border-[#f1f5f9] px-4 py-4">
                      <div>
                        <p className="text-xs font-medium text-[#64748b]">
                          Existing Client Due
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#94a3b8]">
                          Outstanding balance
                        </p>
                      </div>
                      <p className="text-sm font-bold text-[#d97706]">
                        {formatCurrency(totalDue)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between bg-[rgba(240,253,250,0.50)] px-4 py-4">
                      <div>
                        <p className="text-xs font-semibold text-[#115e59]">
                          Company Refund
                        </p>
                        <p className="mt-0.5 text-[10px] text-[#0d9488]">
                          Amount adjusted against client due
                        </p>
                      </div>
                      <p className="text-sm font-bold text-[#0f766e]">
                        − {formatCurrency(totalRefund)}
                      </p>
                    </div>

                  </div>
                </div>

                {/* Final adjustment */}
                <div className={`relative overflow-hidden rounded-2xl border p-5 ${
                  finalClientDue > 0
                    ? "border-[#fde68a] bg-gradient-to-br from-[#fffbeb] to-[#fff7ed]"
                    : finalClientDue < 0
                    ? "border-[#a7f3d0] bg-gradient-to-br from-[#ecfdf5] to-[#f0fdfa]"
                    : "border-[#99f6e4] bg-gradient-to-br from-[#f0fdfa] to-[#ecfeff]"
                }`}>

                  <div className="relative z-10">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#64748b]">
                        Final Adjustment Amount
                      </p>
                      <CheckCircle2 size={20} className={
                        finalClientDue === 0
                          ? "text-[#0d9488]"
                          : finalClientDue > 0
                          ? "text-[#d97706]"
                          : "text-[#059669]"
                      } />
                    </div>

                    <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0f172a] sm:text-4xl">
                      {formatCurrency(Math.abs(finalClientDue))}
                    </h2>

                    <div className="mt-4 inline-flex rounded-full bg-[rgba(255,255,255,0.80)] px-3 py-2 text-xs font-bold shadow-sm">
                      <span className={
                        finalClientDue > 0
                          ? "text-[#b45309]"
                          : finalClientDue < 0
                          ? "text-[#047857]"
                          : "text-[#0f766e]"
                      }>
                        {finalClientDue > 0
                          ? "Client Still Needs to Pay"
                          : finalClientDue < 0
                          ? "Company Needs to Pay Client"
                          : "Account Fully Settled"}
                      </span>
                    </div>

                    <p className="mt-3 text-[11px] leading-relaxed text-[#64748b]">
                      {finalClientDue > 0
                        ? "After adjusting the company refund, the client has an outstanding balance to pay."
                        : finalClientDue < 0
                        ? "The refund exceeds the outstanding due. The company needs to pay the remaining amount to the client."
                        : "The refund and outstanding due are equal. No further payment is required."}
                    </p>
                  </div>

                  <div className="pointer-events-none absolute -bottom-12 -right-8 h-40 w-40 rounded-full bg-[rgba(255,255,255,0.40)] blur-2xl" />
                </div>
                {finalClientDue > 0 ? (
 <button
  type="button"
  disabled={isSendingPaymentEmail}
  onClick={handleNotifyClientToPay}
  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563eb] px-6 py-2.5 text-xs font-bold text-[#ffffff] shadow-md transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-60"
>
  {isSendingPaymentEmail ? (
    <>
      <RefreshCw size={15} className="animate-spin" />
      Sending Email...
    </>
  ) : (
    <>
      <Send size={15} />
      Notify Client to Pay
    </>
  )}
</button>
) : (
  <button
  type="button"
  disabled={isCreatingRefund}
  onClick={handleProcessRefundToClient}
  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#a7f3d0] bg-[#059669] px-6 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-60"
>
  {isCreatingRefund ? (
    <>
      <RefreshCw size={15} className="animate-spin" />
      Creating Refund...
    </>
  ) : (
    <>
      <Wallet size={15} />
      Process Refund to Client
    </>
  )}
</button>
)}

{refundCreationMessage && (
  <p className="mt-3 text-center text-xs font-semibold text-slate-700">
    {refundCreationMessage}
  </p>
)}
   {paymentEmailMessage && (
  <p className="mt-3 text-xs font-semibold text-center text-[#334155]">
    {paymentEmailMessage}
  </p>
)}
                {/* Calculation formula */}
                <div className="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
                    Calculation
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#334155]">
                    {formatCurrency(totalDue)} − {formatCurrency(totalRefund)} = {formatCurrency(finalClientDue)}
                  </p>
                </div>
    
      {/* Footer */}
      <div className="border-t border-[#f1f5f9] bg-[rgba(248,250,252,0.80)] px-5 py-4 sm:px-7">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[10px] text-[#94a3b8]">
            Curate Health Services
            <br />
            Refund Calculation Summary
          </p>
  

 
          
        </div>
      </div>
              </div>
            );
          })()
        ) : null}
      </div>


    </div>
  </div>
)}
{pendingRefundClient && pendingRefundDetails && (
 <div
  ref={refundPdfRef}
  id="refund-pdf-content"
  style={{
    position: "absolute",
    left: "-10000px",
    top: 0,
    width: "794px",
    minHeight: "900px",
    height: "auto",
    display: "block",
    overflow: "visible",
    visibility: "visible",
    opacity: 1,
    background: "#ffffff",
    color: "#1e293b",
    fontFamily: "Arial, sans-serif",
    padding: "45px",
    zIndex: -1,
  }}
>
    <div style={{ borderBottom: "3px solid #0f766e", paddingBottom: 20 }}>
      <img
        src="/Icons/Curate-logoq.png"
        crossOrigin="anonymous"
        style={{ width: 75, height: 75, objectFit: "contain" }}
        alt="Curate"
      />

      <h1 style={{ color: "#0f766e", marginBottom: 5 }}>
        CURATE HEALTH SERVICES
      </h1>

      <h2>Refund Settlement Statement</h2>

      <p style={{ color: "#64748b" }}>
        Client Financial Adjustment Summary
      </p>
    </div>

    <div style={{ marginTop: 30 }}>
      <h3>Client Information</h3>

      <p>
        <strong>Client Name:</strong>{" "}
        {pendingRefundClient.ClientName ||
          pendingRefundClient.PatientName ||
          "Client"}
      </p>

      <p>
        <strong>Client ID:</strong>{" "}
        {pendingRefundClient.ClientId || "-"}
      </p>
    </div>

    <div style={{ marginTop: 30 }}>
      <h3>Financial Breakdown</h3>

      {[
        ["Total Invoices", pendingRefundDetails.TotalInvoices],
        ["Total Invoice Amount", pendingRefundDetails.TotalClientAmount],
        ["Total Amount Paid", pendingRefundDetails.TotalPaid],
        ["Existing Client Due", pendingRefundDetails.TotalDue],
        ["Company Refund", pendingRefundDetails.TotalRefund],
      ].map(([label, value]: any) => (
        <div
          key={label}
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "16px 12px",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          <strong>{label}</strong>
          <strong>
            {label === "Total Invoices"
              ? value || 0
              : formatCurrency(value)}
          </strong>
        </div>
      ))}
    </div>

    <div
      style={{
        marginTop: 35,
        padding: 25,
        background: "#fff7ed",
        border: "1px solid #fed7aa",
        borderRadius: 12,
      }}
    >
      <p style={{ color: "#92400e", fontWeight: "bold" }}>
        FINAL AMOUNT PAYABLE
      </p>

      <h1 style={{ fontSize: 36 }}>
        {formatCurrency(
          Number(pendingRefundDetails.TotalDue || 0) -
          Number(pendingRefundDetails.TotalRefund || 0)
        )}
      </h1>

      <strong>Client Still Needs to Pay</strong>
    </div>

    <div
      style={{
        marginTop: 60,
        borderTop: "1px solid #cbd5e1",
        paddingTop: 20,
        textAlign: "center",
        color: "#64748b",
      }}
    >
      <strong>Curate Health Services</strong>
      <p>Thank you for choosing our services.</p>
    </div>
  </div>
)}

    </main>
  );
}

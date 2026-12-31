
"use client";

import { useEffect, useState } from "react";
import {
  RefreshCw,
  Search,
  CheckCircle2,
  Clock3,
  AlertCircle,
} from "lucide-react";


 interface ReplacementRecord {
   Team: string;
  _id: string;

  ClientId?: string;
  HCAId?: string;

  ClientName?: string;
  patientName?: string;
  patientPhone?: string;

  HCAName?: string;
  HCAContact?: string;

  ReplacementDate?: string;
  ReplacementTime?: string;

  NewHCAId?: string;
  NewHCAName?: string;
  NewHCAContact?: string;

  ReplacedAt?: string | null;
  UpdatedAt?: string | null;
ReplacementReason?: {
  _id?: string;
  Reason?: string;
  EnterdReason?: string;
};
  OTPValidationInfo?: {
  CLIENT?: {
    sent?: boolean;
    verified?: boolean;
    value?: string;
    VerifiedBy?: string;
    VerifiedAt?: string;
  };

  HCA?: {
    sent?: boolean;
    verified?: boolean;
    value?: string;
    VerifiedBy?: string;
    VerifiedAt?: string;
  };

  NEWHCA?: {
    sent?: boolean;
    verified?: boolean;
    value?: string;
    VerifiedBy?: string;
    VerifiedAt?: string;
  };
};

  ReplacementInformation?: {
    LeavingMode?: string;
    otherLeavingMode?: string;
    privacyConfirmed?: string;
    clientConcern?: string;
    clientConcernNote?: string;
    companyConcern?: string;
    companyConcernNote?: string;
    checkDone?: string;
      Handover?: "Yes" | "No" | "";
  ReplacementType?: "Live" | "Virtual" | "";
  };
}

 
const fetchReplacementRecords = async (
  filters: {
    serviceState: string;
    query: string;
    statusFilter: string;
    monthFilter: string;
    yearFilter: string;
  },
  signal?: AbortSignal
): Promise<ReplacementRecord[]> => {

  const params = new URLSearchParams({
    state: filters.serviceState,
    search: filters.query.trim(),
    status: filters.statusFilter,
    month: filters.monthFilter,
    year: filters.yearFilter,
  });

  const response = await fetch(
    `/api/OTPValidation/Replacement?${params.toString()}`,
    {
      method: "GET",
      cache: "no-store",
      signal,
    }
  );

  if (!response.ok) {
    throw new Error("Unable to fetch replacement records");
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.message);
  }

  return result.data;
};



const formatDateTime = (date?: string, time?: string) => {
  if (!date) return "—";

  const parsed = new Date(`${date}T${time || "00:00"}:00`);

  if (Number.isNaN(parsed.getTime())) return "—";

  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

function Verification({ verified }: { verified?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
      verified
        ? "bg-emerald-50 text-emerald-700"
        : "bg-amber-50 text-amber-700"
    }`}>
      {verified ? <CheckCircle2 size={13} /> : <Clock3 size={13} />}
      {verified ? "Verified" : "Pending"}
    </span>
  );
}
const REPLACEMENT_CACHE_TTL = 60 * 1000;

const getReplacementCacheKey = (filters: {
  serviceState: string;
  query: string;
  statusFilter: string;
  monthFilter: string;
  yearFilter: string;
}) =>
  `replacement-table:${JSON.stringify([
    filters.serviceState,
    filters.query.trim(),
    filters.statusFilter,
    filters.monthFilter,
    filters.yearFilter,
  ])}`;

const readReplacementCache = (key: string) => {
  if (typeof window === "undefined") return null;

  try {
    const cached = window.localStorage.getItem(key);
    if (!cached) return null;

    const parsed = JSON.parse(cached) as {
      data: ReplacementRecord[];
      timestamp: number;
    };

    return {
      data: parsed.data,
      isFresh: Date.now() - parsed.timestamp < REPLACEMENT_CACHE_TTL,
    };
  } catch {
    return null;
  }
};

const writeReplacementCache = (
  key: string,
  data: ReplacementRecord[]
) => {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      key,
      JSON.stringify({ data, timestamp: Date.now() })
    );
  } catch {
    // Storage can be unavailable or full; the network data still works.
  }
};

interface ReplacementTableProps {
  serviceState: string;
  query: string;
  statusFilter: string;
  monthFilter: string;
  yearFilter: string;
  onCountChange: (count: number) => void;
}
export default function ReplacementTable({
  serviceState,
  query,
  statusFilter,
  monthFilter,
  yearFilter,
    onCountChange,
}: ReplacementTableProps) {
  const [records, setRecords] = useState<ReplacementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastUpdated, setLastUpdated] = useState("");
  const [teamFilter, setTeamFilter] = useState("All");


useEffect(() => {
  let active = true;
  let timer: ReturnType<typeof setTimeout>;
  let controller: AbortController | null = null;

  const filters = {
    serviceState,
    query,
    statusFilter,
    monthFilter,
    yearFilter,
  };
  const cacheKey = getReplacementCacheKey(filters);

  const loadData = async () => {
    controller = new AbortController();

    try {
      const data = await fetchReplacementRecords(filters, controller.signal);

      if (!active) return;

      setRecords(data);
      writeReplacementCache(cacheKey, data);
      onCountChange(data.length);
      setError("");
      setLastUpdated(new Date().toLocaleTimeString("en-IN"));

    } catch (err) {
      if (!active || controller.signal.aborted) return;

      const cached = readReplacementCache(cacheKey);
      if (cached?.data) {
        setRecords(cached.data);
        onCountChange(cached.data.length);
        setError("");
        setLastUpdated("Cached data");
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong"
        );
      }

    } finally {
      if (active) {
        setLoading(false);
        timer = setTimeout(loadData, 15000);
      }
    }
  };

  const cached = readReplacementCache(cacheKey);
  if (cached?.data) {
    setRecords(cached.data);
    onCountChange(cached.data.length);
    setLoading(!cached.isFresh);
  } else {
    setLoading(true);
  }

  loadData();

  return () => {
    active = false;
    clearTimeout(timer);
    controller?.abort();
  };

}, [
  serviceState,
  query,
  statusFilter,
  monthFilter,
  yearFilter,
  refreshKey,
  onCountChange,
]);

const refreshFreshData = () => {
  setLoading(true);
  setError("");
  setRefreshKey((key) => key + 1);
};


  const filteredRecords = records.filter((record) => {
    if (teamFilter === "All") return true;

    const team = String(record.Team ?? "").trim().replace(/\s+/g, "").toLowerCase();
    const selectedTeam = teamFilter.replace(/\s+/g, "").toLowerCase();

    return team === selectedTeam || team === selectedTeam.replace("team", "");
  });

  useEffect(() => {
    onCountChange(filteredRecords.length);
  }, [filteredRecords.length, onCountChange]);

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Replacement Records
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Monitor HCA replacements and verification.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Auto refresh: 15 seconds
          </div>
          <button
            type="button"
            onClick={refreshFreshData}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-teal-600 bg-teal-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={14}
              className={loading ? "animate-spin" : ""}
            />
          Refresh
          </button>
        </div>
      </div>

      {/* Team Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-semibold text-slate-600">Team:</span>
        {["All", "Team 1", "Team 2", "Team 3"].map((team) => (
          <button
            key={team}
            type="button"
            onClick={() => setTeamFilter(team)}
            className={`rounded-lg border px-4 py-2 text-xs font-semibold transition ${
              teamFilter === team
                ? "border-teal-600 bg-teal-600 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-700"
            }`}
          >
            {team}
          </button>
        ))}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-slate-500">Total Replacements</p>
          <p className="mt-2 text-2xl font-bold text-slate-800">
            {filteredRecords.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-slate-500">Client Verified</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            {filteredRecords.filter(
              x => x.OTPValidationInfo?.CLIENT?.verified
            ).length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-slate-500">New HCA Verified</p>
          <p className="mt-2 text-2xl font-bold text-teal-600">
            {filteredRecords.filter(
              x => x.OTPValidationInfo?.NEWHCA?.verified
            ).length}
          </p>
        </div>
      </div>

    

      {/* Last updated */}
      <p className="text-xs text-slate-400">
        Last updated: {lastUpdated || "Waiting for data"}
      </p>

      {/* Loading and error */}
      {loading && (
        <div className="rounded-xl border bg-white p-10 text-center">
          <RefreshCw className="mx-auto animate-spin text-teal-600" />
          <p className="mt-3 text-sm text-slate-500">
            Loading replacement records...
          </p>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mr-2 inline" size={16} />
          {error}
        </div>
      )}

      {!loading && !error && (
        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="max-h-[70vh] overflow-auto">
            <table className="w-full min-w-[1750px] border-collapse text-left">
              <thead className="sticky top-0 z-10 bg-teal-50">
                <tr className="text-xs font-bold uppercase text-teal-900">
                  {[
                    "S.No",
                    "Patient Name",
                    "HCA Name",
                    "Replacement Date & Time",
                    "Team",
                    "OTP Client / HCA",
                    "Bag Checked",
                    "Reason Replacement",
                    "Client Concern",
                    "Mode of Leaving",
                    "New HCA Name",
                    "Client OTP / HCA OTP",
                    "Handover",
                    "Replacement Type",
                  ].map((heading) => (
                    <th key={heading} className="whitespace-nowrap border-b px-4 py-4">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((item, index) => {
                  const otp = item.OTPValidationInfo;
                  const info = item.ReplacementInformation;

                  return (
                    <tr
                      key={item._id}
                      className="border-b text-sm hover:bg-teal-50/40"
                    >
                      <td className="px-4 py-4">{index + 1}</td>

                      <td className="px-4 py-4 font-semibold">
                        {item.patientName || item.ClientName || "—"}
                      </td>

                      <td className="px-4 py-4">
                        {item.HCAName || "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        {formatDateTime(
                          item.ReplacementDate,
                          item.ReplacementTime
                        )}
                      </td>

                      <td className="px-4 py-4">
                        {item.Team || "—"}
                      </td>
                    
<td className="px-4 py-4">
  <div className="space-y-2">

    {/* Client OTP */}
    <div className="flex items-center gap-2">
      <span className="w-14 text-xs font-medium text-slate-500">
        Client
      </span>

      <span className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 font-mono text-sm font-bold tracking-widest text-blue-700">
        {otp?.CLIENT?.sent
          ? otp?.CLIENT?.value || "Not Available"
          : "Not Sent"}
      </span>
    </div>

    {/* Existing HCA OTP */}
    <div className="flex items-center gap-2">
      <span className="w-14 text-xs font-medium text-slate-500">
        HCA
      </span>

      <span className="rounded-lg border border-purple-200 bg-purple-50 px-3 py-1.5 font-mono text-sm font-bold tracking-widest text-purple-700">
        {otp?.HCA?.sent
          ? otp?.HCA?.value || "Not Available"
          : "Not Sent"}
      </span>
    </div>

  </div>
</td>


                      <td className="px-4 py-4">
                        {info?.checkDone || "—"}
                      </td>

      
<td className="px-4 py-4">
  <div className="font-medium text-gray-800">
    {item.ReplacementReason?.Reason || "N/A"}
  </div>

  {item.ReplacementReason?.EnterdReason && (
    <p className="mt-1 text-xs text-gray-500">
      {item.ReplacementReason.EnterdReason}
    </p>
  )}
</td>

                      <td className="px-4 py-4">
                        {info?.clientConcern || "—"}
                      </td>

                      <td className="px-4 py-4">
                        {info?.LeavingMode || "—"}
                      </td>

                      <td className="px-4 py-4 font-semibold text-teal-700">
                        {item.NewHCAName || "—"}
                      </td>

                      <td className="px-4 py-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="w-16 text-xs">Client</span>
                            <Verification verified={otp?.CLIENT?.verified} />
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="w-16 text-xs">HCA</span>
                            <Verification verified={otp?.HCA?.verified} />
                          </div>
                        </div>
                      </td>

                  <td className="px-4 py-4">
  <span
    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
      info?.Handover === "Yes"
        ? "bg-emerald-50 text-emerald-700"
        : info?.Handover === "No"
        ? "bg-red-50 text-red-700"
        : "bg-slate-100 text-slate-500"
    }`}
  >
    {info?.Handover || "—"}
  </span>
</td>

                  <td className="px-4 py-4">
  <span
    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
      info?.ReplacementType === "Live"
        ? "bg-blue-50 text-blue-700"
        : info?.ReplacementType === "Virtual"
        ? "bg-purple-50 text-purple-700"
        : "bg-slate-100 text-slate-500"
    }`}
  >
    {info?.ReplacementType || "—"}
  </span>
</td>
                    </tr>
                  );
                })}

                {filteredRecords.length === 0 && (
                  <tr>
                    <td colSpan={13} className="px-4 py-12 text-center text-slate-500">
                      No replacement records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}

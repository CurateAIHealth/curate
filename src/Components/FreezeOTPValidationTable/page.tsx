
"use client";

import { useEffect, useRef, useState } from "react";
import {
  RefreshCw,
  CheckCircle2,
  Clock3,
  AlertCircle,
  KeyRound,
  Snowflake,
} from "lucide-react";

interface FreezeRecord {
  Team: any;
  _id: string;
  ClientName?: string;
  patientName?: string;
  HCAName?: string;
  ClientId?: string;
  HCAId?: string;
  Type?: string[];
  ServiceState?: string;
  Month?: string;

  FreezeInformation?: {
    Reason?: string;
    OtherReason?: string;
    FreezeStartDate?: string;
    FreezeStartTime?: string;
    FreezeEndDate?: string;
    FreezeEndTime?: string;
    ExpectedFreezeDays?: number;
    AdditionalNotes?: string;
    UpdatedCareTakerStatus?: string;
    CheckRequestedByClient?: string;
    ClientConcern?: string;
    ClientConcernNote?: string;
    UpdatedAt?: string | Date;
GoingToTakeService?: string;
ModeOfLeaving?: string;
BagChecked?: string;
    OTPVerification?: {
      CLIENT?: {
        verified?: boolean;
        VerifiedBy?: string;
        VerifiedAt?: string;
        Mode?: string;
        value?: string;
      };
      HCA?: {
        verified?: boolean;
        VerifiedBy?: string;
        VerifiedAt?: string;
        Mode?: string;
        value?: string;
      };
      ADMIN?: {
        verified?: boolean;
        VerifiedBy?: string;
        VerifiedAt?: string;
        Mode?: string;
      };
    };
  };
}

interface Filters {
  serviceState: string;
  query: string;
  statusFilter: string;
  monthFilter: string;
  yearFilter: string;
}

interface FreezeTableProps extends Filters {
  onCountChange: (count: number) => void;
}

const freezeCache = new Map<
  string,
  {
    data: FreezeRecord[];
    expiresAt: number;
  }
>();

const CACHE_TTL_MS = 15000;

const display = (value: unknown) =>
  value === null || value === undefined || value === ""
    ? "—"
    : String(value);

const getTeamNumber = (team: unknown): "1" | "2" | "3" | null => {
  const values = Array.isArray(team)
    ? team
    : typeof team === "object" && team !== null
      ? Object.values(team)
      : [team];

  for (const value of values) {
    if (value === null || value === undefined) continue;

    const text = String(value).trim();

    if (/^team\s*[-:]?\s*1$/i.test(text) || /^1$/.test(text)) return "1";
    if (/^team\s*[-:]?\s*2$/i.test(text) || /^2$/.test(text)) return "2";
    if (/^team\s*[-:]?\s*3$/i.test(text) || /^3$/.test(text)) return "3";
  }

  return null;
};

const formatDateTime = (value?: string | Date) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const fetchFreezeRecords = async (
  filters: Filters,
  signal?: AbortSignal,
  forceRefresh = false
): Promise<FreezeRecord[]> => {
  const params = new URLSearchParams({
    state: filters.serviceState,
    search: filters.query.trim(),
    status: filters.statusFilter,
    month: filters.monthFilter,
    year: filters.yearFilter,
  });

  const cacheKey = params.toString();

  if (!forceRefresh) {
    const cached = freezeCache.get(cacheKey);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
  }

  const response = await fetch(
    `/api/OTPValidation/Freeze?${cacheKey}`,
    {
      method: "GET",
      cache: "no-store",
      signal,
    }
  );

  if (!response.ok) {
    throw new Error("Unable to fetch Freeze records");
  }

  const result = await response.json();


  if (!result.success) {
    throw new Error(
      result.message || "Unable to fetch Freeze records"
    );
  }

  const data = result.data ?? [];

  freezeCache.set(cacheKey, {
    data,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  return data;
};

function Verification({
  verified,
  value,
  mode,
}: {
  verified?: boolean;
  value?: string;
  mode?: string;
}) {
  return (
    <div className="space-y-1.5">
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
          verified
            ? "bg-emerald-50 text-emerald-700"
            : "bg-amber-50 text-amber-700"
        }`}
      >
        {verified ? (
          <CheckCircle2 size={13} />
        ) : (
          <Clock3 size={13} />
        )}

        {verified ? "Verified" : "Pending"}
      </span>

      {value && (
        <div className="flex items-center gap-1 font-mono text-xs">
          <KeyRound size={12} />
          {value}
        </div>
      )}

      {mode && (
        <p className="text-[11px] text-slate-400">
          {mode}
        </p>
      )}
    </div>
  );
}

function InfoBadge({
  value,
  color = "teal",
}: {
  value: unknown;
  color?: "teal" | "blue" | "amber" | "slate";
}) {
  const styles = {
    teal: "bg-teal-50 text-teal-700 border-teal-100",
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    amber: "bg-amber-50 text-amber-700 border-amber-100",
    slate: "bg-slate-50 text-slate-600 border-slate-200",
  };

  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${styles[color]}`}
    >
      {display(value)}
    </span>
  );
}

export default function FreezeOTPValidationTable({
  serviceState,
  query,
  statusFilter,
  monthFilter,
  yearFilter,
  onCountChange,
}: FreezeTableProps) {
  const [records, setRecords] = useState<FreezeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [teamFilter, setTeamFilter] = useState("ALL");

  const [refreshRequest, setRefreshRequest] = useState(0);

  const forceRefreshRef = useRef(false);

  useEffect(() => {
    let active = true;

    let timer: ReturnType<typeof setTimeout>;

    let controller: AbortController | null = null;

    const loadData = async (forceRefresh = false) => {
      controller = new AbortController();

      if (forceRefresh) setRefreshing(true);

      try {
        const data = await fetchFreezeRecords(
          {
            serviceState,
            query,
            statusFilter,
            monthFilter,
            yearFilter,
          },
          controller.signal,
          forceRefresh
        );

        if (!active) return;

        setRecords(data);
        setError("");

        setLastUpdated(
          new Date().toLocaleTimeString("en-IN")
        );
      } catch (err) {
        if (!active || controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong"
        );
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);

          timer = setTimeout(
            () => loadData(false),
            15000
          );
        }
      }
    };

    setLoading(true);

    const shouldForceRefresh = forceRefreshRef.current;

    forceRefreshRef.current = false;

    loadData(shouldForceRefresh);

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
    refreshRequest,
    onCountChange,
  ]);

  const filteredRecords = teamFilter === "ALL"
    ? records
    : records.filter((item) => getTeamNumber(item.Team) === teamFilter);

  useEffect(() => {
    onCountChange(filteredRecords.length);
  }, [filteredRecords, onCountChange]);

  const totalRecords = filteredRecords.length;

  const clientVerified = filteredRecords.filter(
    (item) =>
      item.FreezeInformation?.OTPVerification?.CLIENT?.verified
  ).length;

  const hcaVerified = filteredRecords.filter(
    (item) =>
      item.FreezeInformation?.OTPVerification?.HCA?.verified
  ).length;

  const bothVerified = filteredRecords.filter(
    (item) =>
      item.FreezeInformation?.OTPVerification?.CLIENT?.verified &&
      item.FreezeInformation?.OTPVerification?.HCA?.verified
  ).length;

  return (
    <div className="space-y-5">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Snowflake className="text-sky-600" size={21} />

            <h2 className="text-xl font-bold text-slate-800">
              Freeze Records
            </h2>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Monitor freeze details and Client/HCA OTP verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">

          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Auto refresh: 15 seconds
          </span>

          {lastUpdated && (
            <span>· Updated {lastUpdated}</span>
          )}

          <button
            type="button"
            onClick={() => {
              forceRefreshRef.current = true;
              setRefreshRequest((request) => request + 1);
            }}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm font-semibold text-sky-700 shadow-sm transition hover:bg-sky-50 disabled:opacity-60"
          >
            <RefreshCw
              size={15}
              className={refreshing ? "animate-spin" : ""}
            />

            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* TEAM FILTER */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-semibold text-slate-600">Team:</span>
        {["ALL", "1", "2", "3"].map((team) => (
          <button
            key={team}
            type="button"
            onClick={() => setTeamFilter(team)}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold shadow-sm transition ${
              teamFilter === team
                ? "border-teal-600 bg-teal-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {team === "ALL" ? "All Teams" : `Team ${team}`}
          </button>
        ))}
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-slate-500">
            Total Freezes
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-800">
            {totalRecords}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-slate-500">
            Client Verified
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            {clientVerified}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-slate-500">
            HCA Verified
          </p>
          <p className="mt-2 text-2xl font-bold text-teal-600">
            {hcaVerified}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-slate-500">
            Both Verified
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-800">
            {bothVerified}
          </p>
        </div>

      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {/* TABLE */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="max-h-[65vh] overflow-auto">

          <table className="w-full min-w-[1900px] border-collapse text-left">

            <thead className="sticky top-0 z-20 bg-[#dff9f7]">

              <tr className="text-xs font-extrabold uppercase tracking-wide text-[#073f3d]">

                {[
                  "S.No",
                  "Pt Name",
                  "HCA Name",
                  "Time and Date of Freeze",
                  "Expected Date of Start",
                  "Freeze Because of HCA",
                  "Freeze Because of Client",
                  "Team",
                  "Reason",
                  "Going to Take Service or Not",
                  "OTP from Client and HCA",
                  "Mode of Leaving",
                  "Bag Checked or Not",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="border-b border-r border-teal-100 px-4 py-4 last:border-r-0"
                  >
                    {heading}
                  </th>
                ))}

              </tr>

            </thead>

            <tbody>

              {loading && records.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-5 py-16 text-center text-sm text-slate-500">
                    Loading Freeze records...
                  </td>
                </tr>
              ) : filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-5 py-16 text-center text-sm text-slate-500">
                    No Freeze records found for the selected filters.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item, index) => {

                  const freeze = item.FreezeInformation || {};

                  const otp = freeze.OTPVerification || {};

                  const reason =
                    freeze.Reason || freeze.OtherReason;

                  const freezeByHCA =
                    item.Type?.includes("HCA") ? "Yes" : "No";

                  const freezeByClient =
                    freeze.CheckRequestedByClient || "—";

                  return (
                    <tr
                      key={item._id}
                      className="border-b border-slate-100 text-sm hover:bg-[#f7fffe]"
                    >

                      {/* S.NO */}
                      <td className="whitespace-nowrap px-4 py-4">
                        {index + 1}
                      </td>

                      {/* PATIENT */}
                      <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-800">
                        {display(item.patientName || item.ClientName)}
                      </td>

                      {/* HCA */}
                      <td className="whitespace-nowrap px-4 py-4">
                        {display(item.HCAName)}
                      </td>

                      {/* TIME AND DATE OF FREEZE */}
                      <td className="whitespace-nowrap px-4 py-4">
                        <div className="font-semibold text-slate-700">
                          {display(freeze.FreezeStartDate)}
                        </div>

                        <div className="mt-1 text-xs text-sky-600">
                          {display(freeze.FreezeStartTime)}
                        </div>
                      </td>

                      {/* EXPECTED DATE OF START */}
                      <td className="whitespace-nowrap px-4 py-4">
                        <div className="font-medium text-slate-700">
                          {display(freeze.FreezeEndDate)}
                        </div>

                        <div className="mt-1 text-xs text-slate-500">
                          {display(freeze.FreezeEndTime)}
                        </div>
                      </td>

                      {/* FREEZE BECAUSE OF HCA */}
                      <td className="px-4 py-4">
                        <InfoBadge
                          value={freezeByHCA}
                          color="blue"
                        />
                      </td>

                      {/* FREEZE BECAUSE OF CLIENT */}
                      <td className="px-4 py-4">
                        <InfoBadge
                          value={freezeByClient}
                          color="amber"
                        />
                      </td>
   <td className="px-4 py-4">
                       {item.
Team
}
                      </td>
                      {/* REASON */}
                      <td className="min-w-[220px] px-4 py-4">
                        <div className="space-y-1">
                          <InfoBadge
                            value={reason}
                            color="teal"
                          />

                          {freeze.OtherReason && (
                            <p className="max-w-[240px] whitespace-normal text-xs text-slate-500">
                              {freeze.OtherReason}
                            </p>
                          )}

                          {freeze.AdditionalNotes && (
                            <p className="max-w-[240px] whitespace-normal text-xs text-slate-500">
                              {freeze.AdditionalNotes}
                            </p>
                          )}
                        </div>
                      </td>

                  
                    {/* GOING TO TAKE SERVICE */}
<td className="px-4 py-4">
  <InfoBadge
    value={freeze.GoingToTakeService}
    color="blue"
  />
</td>

                      {/* OTP */}
                      <td className="min-w-[180px] space-y-3 px-4 py-4">

                        <div>
                          <p className="mb-1 text-xs font-semibold text-slate-500">
                            CLIENT
                          </p>

                          <Verification
                            verified={otp.CLIENT?.verified}
                            mode={otp.CLIENT?.Mode}
                          />

                          {otp.CLIENT?.VerifiedBy && (
                            <p className="mt-1 text-[10px] text-slate-400">
                              {otp.CLIENT.VerifiedBy}
                            </p>
                          )}
                        </div>

                        <div className="border-t border-slate-100 pt-2">
                          <p className="mb-1 text-xs font-semibold text-slate-500">
                            HCA
                          </p>

                          <Verification
                            verified={otp.HCA?.verified}
                            mode={otp.HCA?.Mode}
                          />

                          {otp.HCA?.VerifiedBy && (
                            <p className="mt-1 text-[10px] text-slate-400">
                              {otp.HCA.VerifiedBy}
                            </p>
                          )}
                        </div>

                      </td>

                    
                     {/* MODE OF LEAVING */}
<td className="px-4 py-4">
  <span className="font-medium text-slate-700">
    {display(freeze.ModeOfLeaving)}
  </span>
</td>

                    {/* BAG CHECKED */}
<td className="px-4 py-4">
  <InfoBadge
    value={freeze.BagChecked}
    color="teal"
  />
</td>

                    </tr>
                  );
                })
              )}

            </tbody>

          </table>

        </div>

      </div>

    </div>
  );
}

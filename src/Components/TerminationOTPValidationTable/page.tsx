"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCw, CheckCircle2, Clock3, AlertCircle, KeyRound } from "lucide-react";

interface TerminationRecord {
  Team: any;
  _id: string;
  ClientName?: string;
  PatientName?: string;
  HCAName?: string;
  TerminationDate?: string;
  TerminationTime?: string;
  ServiceState?: string;
  Month?: string;
  RefundStatus?: string;
  BagCheckDone?: string;
  HCAAvailabilityAfterTermination?: string;
  TotalMoneyPaid?: number | string;
  BalanceDue?: number | string;
  TerminationMode?: string;
  TerminationReason?: string;
  Feedback?: string;
  TerminationReasonDetails?: {
  Reason?: string;
  EnterdReason?: string;
  ReplacementDate?: string;
  ReplacementTime?: string;
};
  OTPValidations?: {
    CLIENT?: { value?: string; verified?: boolean; VerifiedBy?: string; VerifiedAt?: string };
    HCA?: { value?: string; verified?: boolean; VerifiedBy?: string; VerifiedAt?: string };
    RefundStatus?: string;
    BagCheckDone?: string;
    HCAAvailabilityAfterTermination?: string;
    TotalMoneyPaid?: number | string;
    BalanceDue?: number | string;
    TerminationMode?: string;
    TerminationReason?: string;
    Feedback?: string;
  };
  UpdatedAt?: string | Date;
}

interface Filters {
  serviceState: string;
  query: string;
  statusFilter: string;
  monthFilter: string;
  yearFilter: string;
}

interface TerminationTableProps extends Filters {
  onCountChange: (count: number) => void;
}

const terminationCache = new Map<string, { data: TerminationRecord[]; expiresAt: number }>();
const CACHE_TTL_MS = 15_000;

const fetchTerminationRecords = async (
  filters: Filters,
  signal?: AbortSignal,
  forceRefresh = false
): Promise<TerminationRecord[]> => {
  const params = new URLSearchParams({
    state: filters.serviceState,
    search: filters.query.trim(),
    status: filters.statusFilter,
    month: filters.monthFilter,
    year: filters.yearFilter,
  });
  const cacheKey = params.toString();

  if (!forceRefresh) {
    const cached = terminationCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
  }

  const response = await fetch(`/api/OTPValidation/Termination?${cacheKey}`, {
    method: "GET",
    cache: "no-store",
    signal,
  });

  if (!response.ok) throw new Error("Unable to fetch termination records");
  const result = await response.json();
  console.log("Fetched termination records:", result);
  if (!result.success) throw new Error(result.message || "Unable to fetch termination records");
  const data = result.data ?? [];
  terminationCache.set(cacheKey, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  return data;
};

function Verification({
  verified,
  Value,
}: {
  verified?: boolean;
  Value: any;
}) {
  return (
    <div className="inline-flex items-center gap-2">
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

      {Value !== null && Value !== undefined && Value !== "" && (
        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs font-bold tracking-[0.15em] text-slate-700">
          <KeyRound size={12} className="text-slate-400" />
          {Value}
        </span>
      )}
    </div>
  );
}

const display = (value: unknown) => value === null || value === undefined || value === "" ? "—" : String(value);
const money = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "—";
  const amount = Number(value);
  return Number.isFinite(amount) ? `₹${amount.toLocaleString("en-IN")}` : String(value);
};

export default function TerminationOTPValidationTable({
  serviceState,
  query,
  statusFilter,
  monthFilter,
  yearFilter,
  onCountChange,
}: TerminationTableProps) {
  const [records, setRecords] = useState<TerminationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [refreshRequest, setRefreshRequest] = useState(0);
  const [teamFilter, setTeamFilter] = useState("All");
  const forceRefreshRef = useRef(false);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let controller: AbortController | null = null;

    const loadData = async (forceRefresh = false) => {
      controller = new AbortController();
      if (forceRefresh) setRefreshing(true);
      try {
        const data = await fetchTerminationRecords(
          { serviceState, query, statusFilter, monthFilter, yearFilter },
          controller.signal,
          forceRefresh
        );
        if (!active) return;
        setRecords(data);
        setError("");
        setLastUpdated(new Date().toLocaleTimeString("en-IN"));
      } catch (err) {
        if (!active || controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
          timer = setTimeout(() => loadData(false), 15000);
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
  }, [serviceState, query, statusFilter, monthFilter, yearFilter, refreshRequest]);

  const getField = (record: TerminationRecord, rootKey: keyof TerminationRecord, nestedKey: keyof NonNullable<TerminationRecord["OTPValidations"]>) =>
    record[rootKey] ?? record.OTPValidations?.[nestedKey];

  const matchesTeamFilter = (record: TerminationRecord) => {
    if (teamFilter === "All") return true;

    const team = record.Team;
    if (typeof team === "object" && team !== null) {
      const teamValue = team.name ?? team.Name ?? team.team ?? team.Team ?? team._id;
      return matchesTeamFilter;
    }

    const teamText = String(team ?? "").trim().toLowerCase();
    const selectedTeam = teamFilter.replace("Team ", "");
    return teamText === selectedTeam || teamText === `team ${selectedTeam}`;
  };

  const filteredRecords = records.filter(matchesTeamFilter);

  useEffect(() => {
    onCountChange(filteredRecords.length);
  }, [records, teamFilter, onCountChange]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Termination Records</h2>
          <p className="mt-1 text-sm text-slate-500">Monitor termination details, settlement and client/HCA OTP verification.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Auto refresh: 15 seconds
          </span>
          {lastUpdated && <span>· Updated {lastUpdated}</span>}
          <button
            type="button"
            onClick={() => {
              forceRefreshRef.current = true;
              setRefreshRequest((request) => request + 1);
            }}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-white px-3 py-2 text-sm font-semibold text-teal-700 shadow-sm transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-semibold text-slate-600">Team:</span>
        {["All", "Team 1", "Team 2", "Team 3"].map((team) => (
          <button
            key={team}
            type="button"
            onClick={() => setTeamFilter(team)}
            className={`rounded-lg border px-3 py-2 text-sm font-semibold transition ${
              teamFilter === team
                ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-700 hover:bg-teal-50"
            }`}
          >
            {team}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">Total Terminations</p><p className="mt-2 text-2xl font-bold text-slate-800">{filteredRecords.length}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">Client Verified</p><p className="mt-2 text-2xl font-bold text-emerald-600">{filteredRecords.filter(x => x.OTPValidations?.CLIENT?.verified).length}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">HCA Verified</p><p className="mt-2 text-2xl font-bold text-teal-600">{filteredRecords.filter(x => x.OTPValidations?.HCA?.verified).length}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">Both Verified</p><p className="mt-2 text-2xl font-bold text-slate-800">{filteredRecords.filter(x => x.OTPValidations?.CLIENT?.verified && x.OTPValidations?.HCA?.verified).length}</p></div>
      </div>

      {error && <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={16} />{error}</div>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="max-h-[65vh] overflow-auto">
          <table className="w-full min-w-[1900px] border-collapse text-left">
            <thead className="sticky top-0 z-20 bg-[#dff9f7]">
              <tr className="text-xs font-extrabold uppercase tracking-wide text-[#073f3d]">
                {["S.No", "Client Name", "HCA Name","Team", "Time and Date of Termination", "Refund Status", "Bag Check Done", "HCA Availability After Termination", "Total Money Paid / Balance Due", "Termination Mode", "OTP from Patient", "OTP from HCA", "Termination Reason", "Feedback"].map((heading) => <th key={heading} className="border-b border-r border-teal-100 px-4 py-4 last:border-r-0">{heading}</th>)}
              </tr>
            </thead>
            <tbody>
              {loading && filteredRecords.length === 0 ? (
                <tr><td colSpan={14} className="px-5 py-16 text-center text-sm text-slate-500">Loading termination records...</td></tr>
              ) : filteredRecords.length === 0 ? (
                <tr><td colSpan={14} className="px-5 py-16 text-center text-sm text-slate-500">No termination records found for the selected filters.</td></tr>
              ) : filteredRecords.map((item, index) => {
                const clientOtp = item.OTPValidations?.CLIENT;
                const ClientOTPValue=item.OTPValidations?.CLIENT?.value
                const hcaOtp = item.OTPValidations?.HCA;
                const HCPOTPValue=item.OTPValidations?.HCA?.value
              const dateTime = [item.TerminationDate, item.TerminationTime]
  .filter(Boolean)
  .join(" ");

const reason = item.TerminationReasonDetails?.Reason;
const enteredReason = item.TerminationReasonDetails?.EnterdReason;
                return (
                  <tr key={item._id} className="border-b border-slate-100 text-sm hover:bg-[#f7fffe]">
                    <td className="whitespace-nowrap px-4 py-4">{index + 1}</td>
                    <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-800">{display(item.PatientName || item.ClientName)}</td>
                    <td className="whitespace-nowrap px-4 py-4">{display(item.HCAName)}</td>
                    <td className="whitespace-nowrap px-4 py-4">{item.Team}</td>
                    <td className="whitespace-nowrap px-4 py-4">{display(dateTime)}</td>
                    <td className="px-4 py-4">{display(getField(item, "RefundStatus", "RefundStatus"))}</td>
                    <td className="px-4 py-4">{display(getField(item, "BagCheckDone", "BagCheckDone"))}</td>
                    <td className="px-4 py-4">{display(getField(item, "HCAAvailabilityAfterTermination", "HCAAvailabilityAfterTermination"))}</td>
                    <td className="whitespace-nowrap px-4 py-4"><div>{money(getField(item, "TotalMoneyPaid", "TotalMoneyPaid"))}</div><div className="mt-1 text-xs text-slate-500">Due: {money(getField(item, "BalanceDue", "BalanceDue"))}</div></td>
                    <td className="px-4 py-4">{display(getField(item, "TerminationMode", "TerminationMode"))}</td>
                    <td className="px-4 py-4"><Verification verified={clientOtp?.verified} Value={ClientOTPValue} /><div className="mt-1 text-xs text-slate-500">{display(clientOtp?.VerifiedBy)}</div></td>
                    <td className="px-4 py-4"><Verification verified={hcaOtp?.verified} Value={HCPOTPValue} /><div className="mt-1 text-xs text-slate-500">{display(hcaOtp?.VerifiedBy)}</div></td>
                    
<td className="px-4 py-4 min-w-[220px]">
  <div className="space-y-1.5">

    {reason ? (
      <span className="inline-flex rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700 border border-teal-100">
        {reason}
      </span>
    ) : (
      <span className="text-slate-400">No reason provided</span>
    )}

    {enteredReason && (
      <p className="max-w-[240px] whitespace-normal text-xs leading-5 text-slate-600">
        {enteredReason}
      </p>
    )}

   

  </div>
</td>

                    <td className="px-4 py-4">{display(getField(item, "Feedback", "Feedback"))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

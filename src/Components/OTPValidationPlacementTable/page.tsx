
"use client";

import { useEffect, useState } from "react";
import {
  RefreshCw,
  CheckCircle2,
  Clock3,
  AlertCircle,
} from "lucide-react";

interface PlacementRecord {
  Team: string;
  _id: string;

  ClientId?: string;
  HCAId?: string;

  ClientName?: string;
  patientName?: string;
  patientPhone?: string;

  HCAName?: string;
  HCAContact?: string;

  StartDate?: string;
  EndDate?: string;
  Month?: string;
  Status?: string;
  ServiceState?: string;

  Type?: string | null;
  PDRStatus?: boolean;

  ValidationData?: {
    ClientOTP?: string;
    HCPOTP?: string;

    ClientOTPVerified?: boolean;
    HCAOTPVerified?: boolean;

    ClientSource?: string;
    HCASource?: string;
    ValidateBy?: string;
    VerifiedAt?: string;
    Check?: string;
Collection?: string;
Mode?   : string;
  };
}

interface PlacementTableProps {
  serviceState: string;
  query: string;
  statusFilter: string;
  monthFilter: string;
  yearFilter: string;
  onCountChange: (count: number) => void;
}

const PLACEMENT_CACHE_TTL = 15000;

const placementCache = new Map<
  string,
  { data: PlacementRecord[]; timestamp: number }
>();

const placementRequestCache = new Map<string, Promise<PlacementRecord[]>>();

const getPlacementCacheKey = (filters: {
  serviceState: string;
  query: string;
  statusFilter: string;
  monthFilter: string;
  yearFilter: string;
}) =>
  JSON.stringify([
    filters.serviceState,
    filters.query.trim(),
    filters.statusFilter,
    filters.monthFilter,
    filters.yearFilter,
  ]);
const ServiceExtendedBadge = () => (
  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
    Service Extended
  </span>
);
const getCachedPlacementRecords = (filters: {
  serviceState: string;
  query: string;
  statusFilter: string;
  monthFilter: string;
  yearFilter: string;
}) => placementCache.get(getPlacementCacheKey(filters));

const fetchPlacementRecords = async (
  filters: {
    serviceState: string;
    query: string;
    statusFilter: string;
    monthFilter: string;
    yearFilter: string;
  },
  signal?: AbortSignal,
  forceFresh = false
): Promise<PlacementRecord[]> => {
  const params = new URLSearchParams({
    state: filters.serviceState,
    search: filters.query.trim(),
    status: filters.statusFilter,
    month: filters.monthFilter,
    year: filters.yearFilter,
  });

  const cacheKey = getPlacementCacheKey(filters);
  if (forceFresh) {
    placementCache.delete(cacheKey);
    placementRequestCache.delete(cacheKey);
  }
  const cached = placementCache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < PLACEMENT_CACHE_TTL) {
    return cached.data;
  }

  try {
    let request = placementRequestCache.get(cacheKey);

    if (!request) {
      request = fetch(
        `/api/OTPValidation/Placement?${params.toString()}`,
        {
          method: "GET",
          cache: "no-store",
        }
      ).then(async (response) => {
        if (!response.ok) {
          throw new Error("Unable to fetch placement records");
        }

        const result = await response.json();
console.log("Check Team-----",result)
        if (!result.success) {
          throw new Error(result.message);
        }

        const data = result.data as PlacementRecord[];
        placementCache.set(cacheKey, {
          data,
          timestamp: Date.now(),
        });

        return data;
      }).finally(() => {
        placementRequestCache.delete(cacheKey);
      });

      placementRequestCache.set(cacheKey, request);
    }

    return await request;
  } catch (error) {
    if (cached) return cached.data;
    throw error;
  }
};


function formatPlacementDate(value?: string) {
  if (!value) return "—";

  // Database format: DD/MM/YYYY
  const parts = value.split("/");

  if (parts.length !== 3) return value;

  const [day, month, year] = parts;

  const date = new Date(
    Number(year),
    Number(month) - 1,
    Number(day)
  );

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function PlacementTable({
  serviceState,
  query,
  statusFilter,
  monthFilter,
  yearFilter,
  onCountChange,
}: PlacementTableProps) {
  const [records, setRecords] = useState<PlacementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [teamFilter, setTeamFilter] = useState("All");

  const filteredRecords = records.filter((item) => {
    if (teamFilter === "All") return true;

    const team = String(item.Team || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "");
    const selectedTeam = teamFilter.toLowerCase().replace(/\s+/g, "");

    return team === selectedTeam || team === selectedTeam.replace("team", "");
  });

  useEffect(() => {
    onCountChange(filteredRecords.length);
  }, [filteredRecords.length, onCountChange]);

  useEffect(() => {
    let active = true;

    let timer: ReturnType<typeof setTimeout>;

    let controller: AbortController | null = null;

    const loadData = async (forceFresh = false) => {
      controller = new AbortController();
      const filters = {
        serviceState,
        query,
        statusFilter,
        monthFilter,
        yearFilter,
      };

      const cached = getCachedPlacementRecords(filters);

      if (cached) {
        if (active) {
          setRecords(cached.data);
          onCountChange(cached.data.length);
          setLoading(false);
          setLastUpdated(
            new Date(cached.timestamp).toLocaleTimeString("en-IN")
          );
        }
      }

      try {
        const data = await fetchPlacementRecords(
          filters,
          controller.signal,
          forceFresh
        );

        if (!active) return;

        setRecords(data);
        onCountChange(data.length);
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
          timer = setTimeout(loadData, 15000);
        }
      }
    };

    setLoading(true);
    loadData(refreshTrigger > 0);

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
    onCountChange,
    refreshTrigger,
  ]);

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Placement OTP Validation
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Monitor placement details and OTP verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Auto refresh: 15 seconds
          </div>
          <button
            type="button"
            onClick={() => {
              setError("");
              setLoading(true);
              setRefreshTrigger((current) => current + 1);
            }}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-white px-3 py-2 text-xs font-semibold text-teal-700 transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-slate-500">
            Total Placements
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-800">
            {filteredRecords.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-slate-500">
            Client Verified
          </p>

          <p className="mt-2 text-2xl font-bold text-emerald-600">
            {filteredRecords.filter(
              (x) => x.ValidationData?.ClientOTPVerified
            ).length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-slate-500">
            HCA Verified
          </p>

          <p className="mt-2 text-2xl font-bold text-teal-600">
            {filteredRecords.filter(
              (x) => x.ValidationData?.HCAOTPVerified
            ).length}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-semibold text-slate-600">Filter by Team:</span>
        {["All", "Team 1", "Team 2", "Team 3"].map((team) => (
          <button
            key={team}
            type="button"
            onClick={() => setTeamFilter(team)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              teamFilter === team
                ? "border-teal-600 bg-teal-600 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-teal-50"
            }`}
          >
            {team}
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-400">
        Last updated: {lastUpdated || "Waiting for data"}
      </p>

      {loading && (
        <div className="rounded-xl border bg-white p-10 text-center">
          <RefreshCw className="mx-auto animate-spin text-teal-600" />

          <p className="mt-3 text-sm text-slate-500">
            Loading placement records...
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
            <table className="w-full min-w-[1500px] border-collapse text-left">

              <thead className="sticky top-0 z-10 bg-teal-50">
                <tr className="text-xs font-bold uppercase text-teal-900">
                  {[
                    "S.No",
                    "Pt Name",
                    "HCA Name",
                    "Time and Date of Placement",
                    "OTP Client / HCA",
                    "PDA - Pre Deployment Assessment",
                    "Team",
                    "Mode of Placement -Virtial / Live",
                    "Collection?",
                    "Quality Check and Safety Check",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="whitespace-nowrap border-b px-4 py-4"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((item, index) => {
                  const validation = item.ValidationData;
const hasValidationData =
  item.ValidationData &&
  Object.keys(item.ValidationData).length > 0;
                  return (
                    <tr
                      key={item._id}
                      className="border-b text-sm hover:bg-teal-50/40"
                    >
                      <td className="px-4 py-4">
                        {index + 1}
                      </td>

                      <td className="px-4 py-4 font-semibold">
                        {item.patientName || item.ClientName || "—"}
                      </td>

                      <td className="px-4 py-4">
                        {item.HCAName || "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        {formatPlacementDate(item.StartDate)}
                      </td>

                      <td className="px-4 py-4">
                        {validation?.ClientOTP || validation?.HCPOTP ? 
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="w-14 text-xs text-slate-500">
                              Client
                            </span>

                            <span className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 font-mono text-sm font-bold tracking-widest text-blue-700">
                              {validation?.ClientOTP || "Not Available"}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="w-14 text-xs text-slate-500">
                              HCA
                            </span>

                            <span className="rounded-lg border border-purple-200 bg-purple-50 px-3 py-1.5 font-mono text-sm font-bold tracking-widest text-purple-700">
                              {validation?.HCPOTP || "Not Available"}
                            </span>
                          </div>

                         
                        </div>:<p className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
  Service Extended
</p>}
                      </td>

                      <td className="px-4 py-4">
                        {item.PDRStatus ? (
                          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                            Completed
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                            Pending
                          </span>
                        )}
                      </td>
<td className="px-4 py-4">
                        {item.Team || "—"}
                      </td>
                <td className="px-4 py-4">
  {hasValidationData ? (
    item.ValidationData?.Mode ? (
      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
        {item.ValidationData.Mode}
      </span>
    ) : (
      <span className="text-xs font-medium text-gray-400">
        Not Specified
      </span>
    )
  ) : (
    <ServiceExtendedBadge />
  )}
</td>

<td className="px-4 py-4">
  {hasValidationData ? (
    item.ValidationData?.Collection ? (
      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
        {item.ValidationData.Collection}
      </span>
    ) : (
      <span className="text-xs font-medium text-gray-400">
        Not Specified
      </span>
    )
  ) : (
    <ServiceExtendedBadge />
  )}
</td>

<td className="px-4 py-4">
  {hasValidationData ? (
    item.ValidationData?.Check ? (
      <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
        {item.ValidationData.Check}
      </span>
    ) : (
      <span className="text-xs font-medium text-gray-400">
        Not Specified
      </span>
    )
  ) : (
    <ServiceExtendedBadge />
  )}
</td>
                    </tr>
                  );
                })}

                {records.length === 0 && (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-12 text-center text-slate-500"
                    >
                      No placement records found.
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

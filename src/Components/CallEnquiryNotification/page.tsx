
"use client";

import { useEffect, useState } from "react";
import { Minimize2, Users, Loader2, RefreshCw } from "lucide-react";
import axios from "axios";

type Staff = {
  employeeId: string;
  name: string;
  email: string;
  department?: string;
  designation?: string;
};

type StaffNotificationModalProps = {
  open: boolean;
  message?: string;
  subMessage?: string;
  onClose: () => void;
  onSend: (emails: string[]) => void;
  buttonText?: string;
};

const StaffNotificationModal = ({
  open,
  subMessage,
  onClose,
  onSend,
  buttonText = "Send Notification",
}: StaffNotificationModalProps) => {

  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [selectedEmployEmails, setSelectedEmployEmails] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch active staff whenever modal opens
  useEffect(() => {
    if (!open) return;

    let mounted = true;

    const fetchActiveStaff = async () => {
      try {
        setLoading(true);
        setError("");
        setStaffList([]);
        setSelectedEmployEmails([]);

        const { data } = await axios.get(
          "/api/staff/GetActiveStaff",
          {
            timeout: 15000,
            headers: {
              "Cache-Control": "no-cache",
            },
          }
        );

        if (!data?.success || !Array.isArray(data.data)) {
          throw new Error(
            data?.message || "Unable to fetch staff information."
          );
        }

        if (mounted) {
          setStaffList(data.data);
        }

      } catch (err: any) {
        console.error("Fetch Active Staff Error:", err);

        if (mounted) {
          setError(
            err.response?.data?.message ||
            err.message ||
            "Unable to load active staff."
          );
        }

      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchActiveStaff();

    return () => {
      mounted = false;
    };

  }, [open]);

  if (!open) return null;

  const allEmails = staffList.map((staff) => staff.email);

  const handleSelectEmploy = (email: string) => {
    setSelectedEmployEmails((prev) =>
      prev.includes(email)
        ? prev.filter((item) => item !== email)
        : [...prev, email]
    );
  };

  const handleSelectAll = () => {
    if (selectedEmployEmails.length === allEmails.length) {
      setSelectedEmployEmails([]);
    } else {
      setSelectedEmployEmails(allEmails);
    }
  };

  const isAllSelected =
    allEmails.length > 0 &&
    selectedEmployEmails.length === allEmails.length;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-3">

      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-teal-800 px-5 py-5 text-white shadow-2xl">

        {/* Header */}
        <div className="flex items-center justify-between">

          <div className="flex items-center gap-2">
            <Users size={20} className="text-emerald-300" />

            <span className="text-sm font-semibold">
              Active Staff Members
            </span>
          </div>

          <Minimize2
            size={24}
            className="cursor-pointer rounded-full p-1 hover:bg-gray-600"
            onClick={onClose}
          />

        </div>

        {/* Title */}
        <div className="mb-4 mt-5 flex flex-col items-center">

          <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-full border border-yellow-300/40 bg-yellow-400/20">
            <span className="animate-pulse text-2xl">🔔</span>
          </div>

          <h2 className="text-xl font-bold tracking-wide text-yellow-400">
            Notify Your Team
          </h2>

          <p className="mt-1 text-center text-xs text-white/80">
            Select active staff members to send the enquiry notification.
          </p>

        </div>

        {/* Staff List */}
        <div className="max-h-64 overflow-y-auto rounded-xl border border-teal-500/30 bg-teal-900/30 p-2">

          {loading ? (

            <div className="flex flex-col items-center justify-center gap-3 py-10">

              <Loader2 className="h-8 w-8 animate-spin text-emerald-300" />

              <p className="text-xs text-white/80">
                Loading active staff members...
              </p>

            </div>

          ) : error ? (

            <div className="flex flex-col items-center gap-3 py-8">

              <p className="text-center text-xs text-red-200">
                {error}
              </p>

              <button
                type="button"
                onClick={() => {
                  // Reopen the modal to trigger a fresh request
                  onClose();
                }}
                className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-teal-800"
              >
                <RefreshCw size={14} />
                Close and Retry
              </button>

            </div>

          ) : staffList.length === 0 ? (

            <p className="py-8 text-center text-sm text-white/70">
              No active staff members found.
            </p>

          ) : (

            <>

              {/* Select All */}
              <label className="mb-2 flex cursor-pointer items-center gap-3 rounded-lg border border-emerald-400/30 bg-teal-700/50 px-3 py-3">

                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={handleSelectAll}
                  className="h-4 w-4 accent-emerald-400"
                />

                <span className="text-sm font-semibold text-emerald-200">
                  Select Entire Team ({staffList.length})
                </span>

              </label>

              {/* Individual Staff */}
              <div className="space-y-1">

                {staffList.map((staff) => (

                  <label
                    key={staff.employeeId}
                    className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-3 transition hover:bg-teal-700/60"
                  >

                    <input
                      type="checkbox"
                      checked={selectedEmployEmails.includes(staff.email)}
                      onChange={() => handleSelectEmploy(staff.email)}
                      className="h-4 w-4 accent-emerald-400"
                    />

                    <div className="min-w-0 flex-1">

                      <p className="text-sm font-semibold">
                        {staff.name}
                      </p>

                      <p className="truncate text-[10px] text-white/60">
                        {staff.email}
                      </p>

                      {staff.designation && (
                        <p className="text-[10px] text-emerald-200/70">
                          {staff.designation}
                        </p>
                      )}

                    </div>

                    {selectedEmployEmails.includes(staff.email) && (
                      <span className="text-emerald-300">✓</span>
                    )}

                  </label>

                ))}

              </div>

            </>

          )}

        </div>

        {/* Selected Count */}
        {!loading && !error && staffList.length > 0 && (
          <p className="mt-3 text-center text-xs text-emerald-200">
            {selectedEmployEmails.length} of {staffList.length} staff selected
          </p>
        )}

        {/* Status */}
        {subMessage && (
          <p className="mt-3 text-center text-xs text-white/90">
            {subMessage}
          </p>
        )}

        {/* Send Button */}
        <button
          type="button"
          disabled={
            loading ||
            !!error ||
            staffList.length === 0 ||
            selectedEmployEmails.length === 0
          }
          onClick={() => onSend(selectedEmployEmails)}
          className="mt-4 w-full rounded-lg bg-white py-3 text-sm font-semibold text-teal-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {buttonText}
          {selectedEmployEmails.length > 0 &&
            ` (${selectedEmployEmails.length})`}
        </button>

      </div>

    </div>
  );
};

export default StaffNotificationModal;

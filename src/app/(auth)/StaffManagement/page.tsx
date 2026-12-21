
"use client";

import { useRouter } from "next/navigation";
import React, {
  useDeferredValue,
  useEffect,
  useState,
} from "react";
import axios from "axios";

type Staff = {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  state: string;
  department: string;
  designation: string;
  joiningDate: string;
  status: "Active" | "Frozen";
  accessTabs: {
    general: string[];
    accounting: string[];
  };
};

const GENERAL_TABS = [
  "Call Enquiry",
  "Deployment",
  "Staff Attendance",
  "Staff Management",
  "Accounts",
  "HCP List",
  "Communication",
  "OTP Validation",
  "Pending PDR",
  "HCP Missing Document",
  "Registration",
  "Notifications",
  "Quality",
  "Company Policy",
  "Training and Knowledge",
];

const ACCOUNTING_TABS = [
  "Timesheet",
  "RevenueAnalytics",
  "HCA Payment",
  "Client Payment",
  "Staff Payment",
  "Invoices",
  "ModifyInvoice",
  "Pending refunds",
  "RefundAccount",
];

const departments = [
  "Development",
  "HR",
  "Finance",
  "Operations",
  "Healthcare",
  "Administration",
];

const designations = [
  "Software Developer",
  "Senior Developer",
  "HR Executive",
  "Manager",
  "Team Lead",
  "Coordinator",
];

const indianStates = [
  { name: "Andhra Pradesh", capital: "Amaravati" },
  { name: "Arunachal Pradesh", capital: "Itanagar" },
  { name: "Assam", capital: "Dispur" },
  { name: "Bihar", capital: "Patna" },
  { name: "Chhattisgarh", capital: "Raipur" },
  { name: "Goa", capital: "Panaji" },
  { name: "Gujarat", capital: "Gandhinagar" },
  { name: "Haryana", capital: "Chandigarh" },
  { name: "Himachal Pradesh", capital: "Shimla" },
  { name: "Jharkhand", capital: "Ranchi" },
  { name: "Karnataka", capital: "Bengaluru" },
  { name: "Kerala", capital: "Thiruvananthapuram" },
  { name: "Madhya Pradesh", capital: "Bhopal" },
  { name: "Maharashtra", capital: "Mumbai" },
  { name: "Manipur", capital: "Imphal" },
  { name: "Meghalaya", capital: "Shillong" },
  { name: "Mizoram", capital: "Aizawl" },
  { name: "Nagaland", capital: "Kohima" },
  { name: "Odisha", capital: "Bhubaneswar" },
  { name: "Punjab", capital: "Chandigarh" },
  { name: "Rajasthan", capital: "Jaipur" },
  { name: "Sikkim", capital: "Gangtok" },
  { name: "Tamil Nadu", capital: "Chennai" },
  { name: "Telangana", capital: "Hyderabad" },
  { name: "Tripura", capital: "Agartala" },
  { name: "Uttar Pradesh", capital: "Lucknow" },
  { name: "Uttarakhand", capital: "Dehradun" },
  { name: "West Bengal", capital: "Kolkata" },
];

const PAGE_SIZE = 20;

export default function StaffManagement() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] =
  useState<string | null>(null);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [cursorByPage, setCursorByPage] = useState<Record<number, string | undefined>>({ 1: undefined });
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [filter, setFilter] = useState("All");
  const [stateFilter, setStateFilter] = useState("All");
  const [page, setPage] = useState(1);
const [statistics, setStatistics] = useState({
  totalEmployees: 0,
  activeEmployees: 0,
  frozenEmployees: 0,
  testEmployees: 0,
  realEmployees: 0,
  stateCounts: [] as { state: string; count: number }[],
  departmentCounts: [] as { department: string; count: number }[],
});
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Staff | null>(null);
  const [activeAccessCategory, setActiveAccessCategory] = useState<"general" | "accounting">("general");
const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const passwordRequirements = [
    { label: "At least 8 characters", test: (value: string) => value.length >= 8 },
    { label: "An uppercase letter", test: (value: string) => /[A-Z]/.test(value) },
    { label: "A lowercase letter", test: (value: string) => /[a-z]/.test(value) },
    { label: "A number", test: (value: string) => /\d/.test(value) },
    { label: "A special character", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
  ];
  const emptyForm = {
    name: "",
    email: "",
    phone: "",
    state: "",
    department: "",
    designation: " ",
    joiningDate: new Date().toISOString().slice(0, 10),
    accessTabs: {
      general: [] as string[],
      accounting: [] as string[],
    },
  };

  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    const nativeAlert = window.alert.bind(window);

    window.alert = (message?: unknown) => {
      document.querySelector("[data-staff-popup]")?.remove();

      const overlay = document.createElement("div");
      overlay.dataset.staffPopup = "true";
      overlay.style.cssText = "position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.5)";

      const popup = document.createElement("div");
      popup.style.cssText = "width:100%;max-width:420px;border-radius:16px;background:#fff;color:#111827;padding:24px;box-shadow:0 20px 50px rgba(0,0,0,.25)";

      const title = document.createElement("h2");
      title.textContent = "Staff Management";
      title.style.cssText = "margin:0 0 10px;font-size:18px;font-weight:700";

      const text = document.createElement("p");
      text.textContent = String(message ?? "");
      text.style.cssText = "margin:0;color:#4b5563;font-size:14px;line-height:1.5;white-space:pre-wrap";

      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "OK";
      button.style.cssText = "display:block;margin:20px 0 0 auto;border:0;border-radius:8px;background:#2563eb;color:#fff;padding:10px 18px;font-size:14px;font-weight:700;cursor:pointer";

      const closePopup = () => overlay.remove();
      button.addEventListener("click", closePopup);
      overlay.addEventListener("click", (event) => {
        if (event.target === overlay) closePopup();
      });

      popup.append(title, text, button);
      overlay.appendChild(popup);
      document.body.appendChild(overlay);
      button.focus();
    };

    return () => {
      window.alert = nativeAlert;
      document.querySelector("[data-staff-popup]")?.remove();
    };
  }, []);
useEffect(() => {
  const fetchStatistics = async () => {
    try {
      const response = await axios.get("/api/staff/stats");

      if (response.data?.success) {
        setStatistics(response.data.data);
      }
    } catch (error) {
      console.error("STAFF_STATS_FETCH_ERROR:", error);
    }
  };

  fetchStatistics();
}, [refreshKey]);
  // Fetch only the requested page. Search and filters are applied in MongoDB.
  useEffect(() => {
    const controller = new AbortController();

    const fetchStaff = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await axios.get("/api/staff/list", {
          params: {
            limit: PAGE_SIZE,
            search: deferredSearch.trim() || undefined,
            status: filter,
            state: stateFilter,
            cursor: cursorByPage[page],
          },
          signal: controller.signal,
        });

        const rows = (response.data?.data ?? []).map((item: any): Staff => ({
          id: item.id ?? item._id?.toString(),
          employeeId: item.employeeId ?? item.EmployeeId ?? "",
          name: item.name ?? item.Name ?? "",
          email: item.email ?? item.Email ?? "",
          phone: item.phone ?? item.Phone ?? "",
          state: item.state ?? item.State ?? "",
          department: item.department ?? item.Department ?? "",
          designation: item.designation ?? item.Designation ?? "",
          joiningDate: item.joiningDate
            ? new Date(item.joiningDate).toISOString().slice(0, 10)
            : item.JoiningDate
              ? new Date(item.JoiningDate).toISOString().slice(0, 10)
              : "",
          status: item.status ?? item.Status ?? "Active",
          accessTabs: {
            general: item.accessTabs?.general ?? [],
            accounting: item.accessTabs?.accounting ?? [],
          },
        }));

        setStaff(rows);
        setHasMore(Boolean(response.data?.pagination?.hasMore));
        setNextCursor(response.data?.pagination?.nextCursor ?? null);
      } catch (err) {
        if (!axios.isCancel(err)) {
          console.error("STAFF_FETCH_ERROR:", err);
          setError(
            axios.isAxiosError(err)
              ? err.response?.data?.message || "Unable to load employees."
              : "Unable to load employees."
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchStaff();
    return () => controller.abort();
  }, [deferredSearch, filter, stateFilter, page, cursorByPage, refreshKey]);

  const activeCount = statistics.activeEmployees;
const frozenCount = statistics.frozenEmployees;
  const stateCounts = staff.reduce<Record<string, number>>((counts, person) => {
    const state = person.state.trim();
    if (state) counts[state] = (counts[state] ?? 0) + 1;
    return counts;
  }, {});



  const openRegister = () => {
    setEditing(null);
    setForm(emptyForm);
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setActiveAccessCategory("general");
    setShowForm(true);
  };

  const openEdit = async (person: Staff) => {
    setEditing(person);
    setForm({
      name: person.name,
      email: person.email,
      phone: person.phone,
      state: person.state,
      department: person.department,
      designation: person.designation,
      joiningDate: person.joiningDate,
      accessTabs: {
        general: person.accessTabs?.general ?? [],
        accounting: person.accessTabs?.accounting ?? [],
      },
    });
    setActiveAccessCategory("general");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setShowForm(true);

    // Fetch the latest saved record before editing.
    try {
      const response = await axios.get(`/api/staff/${person.id}`);
      const employee = response.data?.data;
      if (!employee) return;

      const rawDate = employee.joiningDate ?? employee.JoiningDate;
      const parsedDate = rawDate ? new Date(rawDate) : null;

      setForm({
        name: employee.name ?? employee.Name ?? "",
        email: employee.email ?? employee.Email ?? "",
        phone: employee.phone ?? employee.Phone ?? "",
        state: employee.state ?? employee.State ?? "",
        department: employee.department ?? employee.Department ?? "",
        designation: employee.designation ?? employee.Designation ?? "",
        joiningDate:
          parsedDate && !Number.isNaN(parsedDate.getTime())
            ? parsedDate.toISOString().slice(0, 10)
            : "",
        accessTabs: {
          general: employee.accessTabs?.general ?? [],
          accounting: employee.accessTabs?.accounting ?? [],
        },
      });
    } catch (err) {
      console.error("STAFF_DETAIL_FETCH_ERROR:", err);
      alert(
        axios.isAxiosError(err)
          ? err.response?.data?.message || "Unable to load the latest employee details."
          : "Unable to load the latest employee details."
      );
    }
  };

  const toggleTabAccess = (category: "general" | "accounting", tab: string) => {
    setForm((previous) => {
      const current = previous.accessTabs[category];
      const updated = current.includes(tab)
        ? current.filter((item) => item !== tab)
        : [...current, tab];

      return {
        ...previous,
        accessTabs: {
          ...previous.accessTabs,
          [category]: updated,
        },
      };
    });
  };

  const saveStaff = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      alert("Please complete all required employee details.");
      return;
    }

    if (!editing) {
      if (!passwordRequirements.every(({ test }) => test(password))) {
        alert("Please meet all password requirements.");
        return;
      }
      if (password !== confirmPassword) {
        alert("Passwords do not match.");
        return;
      }
    }

    setSaving(true);

    try {
      if (editing) {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          state: form.state,
          department: form.department.trim(),
          designation: form.designation.trim(),
          joiningDate: form.joiningDate,
          accessTabs: form.accessTabs,
        };

        const response = await axios.put(`/api/staff/${editing.id}`, payload);

        if (!response.data?.success) {
          throw new Error(response.data?.message || "Unable to update employee.");
        }

        alert(response.data.message || "Employee updated successfully.");
      } else {
        const response = await axios.post("/api/staff/register", {
          ...form,
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          department: form.department.trim(),
          designation: form.designation.trim(),
          password,
          confirmPassword,
        });

        if (!response.data?.success) {
          throw new Error(response.data?.message || "Registration failed.");
        }

        alert(response.data.message || "Employee registered successfully.");
      }

      setShowForm(false);
      setEditing(null);
      setPassword("");
      setConfirmPassword("");
      setForm(emptyForm);
      setRefreshKey((value) => value + 1);
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message ||
          (editing ? "Unable to update employee." : "Unable to register employee.")
        : err instanceof Error
          ? err.message
          : editing
            ? "Unable to update employee."
            : "Unable to register employee.";

      alert(message);
    } finally {
      setSaving(false);
    }
  };

 
const toggleStatus = async (person: Staff) => {
  const newStatus: "Active" | "Frozen" =
    person.status === "Active" ? "Frozen" : "Active";

  try {
    setStatusUpdatingId(person.id);

    const response = await axios.patch(
      `/api/staff/${person.id}/status`,
      { status: newStatus }
    );

    if (!response.data?.success) {
      throw new Error(
        response.data?.message || "Unable to update status."
      );
    }

    // Update the current page immediately.
    setStaff((previous) =>
      previous.map((item) =>
        item.id === person.id
          ? { ...item, status: newStatus }
          : item
      )
    );
 setRefreshKey((value) => value + 1);
    alert(response.data.message);
  } catch (error) {
    const message = axios.isAxiosError(error)
      ? error.response?.data?.message || "Unable to update employee status."
      : error instanceof Error
        ? error.message
        : "Unable to update employee status.";

    alert(message);
  } finally {
    setStatusUpdatingId(null);
  }
};


  const inputClass =
    "w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-transparent px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <div className="space-y-6 p-4 md:p-6 text-gray-900 dark:text-white">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
       <img src="/Icons/Curate-logo.png" alt="logo" className="w-17 h-15" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              CurateAI Health
            </p>
            <h1 className="text-2xl font-bold">
              Staff Management
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Register and manage employee access.
            </p>
          </div>
        </div>

<div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
        <button
          onClick={openRegister}
          className="rounded-lg bg-blue-600 px-5 py-3 text-white text-sm font-semibold hover:bg-blue-700"
        >
          + Register New Staff
        </button>
           <button
               onClick={() =>router.push("/DashBoard")}
              className="flex cursor-pointer items-center gap-2 w-full sm:w-auto justify-center px-4 py-2 bg-gradient-to-br from-[#00A9A5] to-[#005f61] hover:from-[#01cfc7] hover:to-[#00403e] text-white rounded-xl font-semibold shadow-lg transition-all duration-150"
            >
              DashBoard
            </button>
            </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
           {
    label: "Total Employees",
    value: statistics.totalEmployees,
  },
  {
    label: "Active Employees",
    value: statistics.activeEmployees,
  },
  {
    label: "Frozen Employees",
    value: statistics.frozenEmployees,
  },
         
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-gray-200 dark:border-gray-800 p-5"
          >
            <p className="text-sm text-gray-500">
              {item.label}
            </p>
            <h2 className="text-3xl font-bold mt-2">
              {item.value.toLocaleString("en-IN")}
            </h2>
          </div>
        ))}
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
            setCursorByPage({ 1: undefined });
          }}
          placeholder="Search name, employee ID, email..."
          className={inputClass}
        />

        <select
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
            setCursorByPage({ 1: undefined });
          }}
          className={inputClass}
        >
          <option value="All">All Employees</option>
          <option value="Active">Active</option>
          <option value="Frozen">Frozen</option>
        </select>

        <select
          value={stateFilter}
          onChange={(e) => {
            setStateFilter(e.target.value);
            setPage(1);
            setCursorByPage({ 1: undefined });
          }}
          className={inputClass}
        >
          <option value="All">All States</option>
          {indianStates.map((state) => (
            <option key={state.name} value={state.name}>
              {state.name}
            </option>
          ))}
        </select>
      </div>

      {/* Employee Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-100 dark:bg-gray-800">
            <tr>
              {[
                "Employee",
                "Employee ID",
                "Department",
                "Designation",
                "Status",
                "Actions",
              ].map((heading) => (
                <th
                  key={heading}
                  className="px-4 py-4 whitespace-nowrap font-semibold"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {staff.map((person) => (
              <tr
                key={person.id}
                className="border-t border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900"
              >
                <td className="px-4 py-4">
                  <p className="font-semibold whitespace-nowrap">
                    {person.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {person.email}
                  </p>
                </td>

                <td className="px-4 py-4 whitespace-nowrap">
                  {person.employeeId}
                </td>

                <td className="px-4 py-4 whitespace-nowrap">
                  {person.department}
                </td>

                <td className="px-4 py-4 whitespace-nowrap">
                  {person.designation}
                </td>

                <td className="px-4 py-4">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      person.status === "Active"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {person.status}
                  </span>
                </td>

                <td className="px-4 py-4">
                  <div className="flex gap-2 items-center">
                    <button
                      onClick={() => openEdit(person)}
                      className="rounded-md border px-3 py-1.5 text-xs hover:bg-gray-100 dark:hover:bg-gray-800"
                    >
                      Edit
                    </button>

               <button
  onClick={() => toggleStatus(person)}
  disabled={statusUpdatingId === person.id}
  className={`rounded-md px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 ${
    person.status === "Active"
      ? "bg-red-600 hover:bg-red-700"
      : "bg-green-600 hover:bg-green-700"
  }`}
>
  {statusUpdatingId === person.id
    ? "Updating..."
    : person.status === "Active"
      ? "Freeze"
      : "Activate"}
</button>
                  </div>
                </td>
              </tr>
            ))}

            {loading && (
              <tr><td colSpan={6} className="p-10 text-center text-gray-500">Loading employees...</td></tr>
            )}

            {!loading && staff.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="p-10 text-center text-gray-500"
                >
                  {error || "No employees found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Cursor Pagination */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <p className="text-sm text-gray-500">
          Showing {staff.length ? (page - 1) * PAGE_SIZE + 1 : 0}
          {staff.length ? ` - ${(page - 1) * PAGE_SIZE + staff.length}` : ""}
          {" · Page "}{page}
        </p>

        <div className="flex gap-2">
          <button
            disabled={page === 1 || loading}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40"
          >Previous</button>

          <span className="px-3 py-2 text-sm">{page}</span>

          <button
            disabled={!hasMore || loading || !nextCursor}
            onClick={() => {
              if (!nextCursor) return;
              setCursorByPage((previous) => ({ ...previous, [page + 1]: nextCursor }));
              setPage((current) => current + 1);
            }}
            className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40"
          >Next</button>
        </div>
      </div>

      {/* Register / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={saveStaff}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-gray-900 p-6 space-y-4 shadow-xl"
          >
           
<div className="flex items-center justify-between ">



  {/* Title */}
  <div className="flex items-center gap-3">
     <img
      src="/Icons/Curate-logo.png"
      alt="Curate Logo"
      className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 object-contain"
    />
    <div>
    <h2 className="text-base sm:text-lg md:text-xl font-bold leading-tight break-words">
      {editing ? "Modify Employee" : "Register New Staff"}
    </h2>
    <p className="hidden sm:block text-xs text-gray-500 mt-1">
      Staff Registration & Management
    </p>
    </div>
  </div>

  {/* Close Button */}
  <button
    type="button"
    onClick={() => setShowForm(false)}
    aria-label="Close registration form"
    className="shrink-0 flex items-center justify-center
      w-9 h-9 sm:w-10 sm:h-10
      rounded-full text-gray-500
      hover:bg-gray-100 dark:hover:bg-gray-800
      hover:text-red-500 transition-colors cursor-pointer
      text-2xl leading-none"
  >
    ×
  </button>

</div>


            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm block mb-1">
                  Full Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value,
                    })
                  }
                  className={inputClass}
                  placeholder="Employee name"
                />
              </div>

             

              <div>
                <label className="text-sm block mb-1">
                  Email *
                </label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      email: e.target.value,
                    })
                  }
                  className={inputClass}
                  placeholder="employee@company.com"
                />

{!editing && (
  <a
    href="https://accounts.google.com/signup"
    target="_blank"
    rel="noopener noreferrer"
    className="text-blue-800 text-xs underline cursor-pointer ml-2 hover:text-blue-600"
  >
    Create Email
  </a>
)}

                {}
                
              </div>

              <div>
                <label className="text-sm block mb-1">
                  Mobile Number *
                </label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      phone: e.target.value,
                    })
                  }
                  className={inputClass}
                  placeholder="Mobile number"
                />
              </div>

              <div>
                <label className="text-sm block mb-1">
                  State *
                </label>
                <select
                  required
                  value={form.state}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      state: e.target.value,
                    })
                  }
                  className={inputClass}
                >
                  <option value="" disabled>
                    Select a state
                  </option>
                  {indianStates.map((state) => (
                    <option key={state.name} value={state.name}>
                      {state.name} — {state.capital}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm block mb-1">
                  Department *
                </label>
                <input
                  required
                  value={form.department}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      department: e.target.value,
                    })
                  }
                  className={inputClass}
                  placeholder="Enter department"
                />
              </div>

              <div>
                <label className="text-sm block mb-1">
                  Designation *
                </label>
                <input
                  required
                  value={form.designation}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      designation: e.target.value,
                    })
                  }
                  className={inputClass}
                  placeholder="Enter designation"
                />
              </div>

              <div>
                <label className="text-sm block mb-1">
                  Joining Date *
                </label>
                <input
                  required
                  type="date"
                  value={form.joiningDate}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      joiningDate: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>
               {!editing && <div>
                <label className="text-sm block mb-1">Password *</label>
                <div className="relative">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-12`}
                    placeholder="Create a strong password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-500 hover:text-blue-600"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>}

              {!editing && <div>
                <label className="text-sm block mb-1">Confirm Password *</label>
                <div className="relative">
                  <input
                    required
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`${inputClass} pr-12`}
                    placeholder="Re-enter password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((visible) => !visible)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-500 hover:text-blue-600"
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
                {confirmPassword && password !== confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">Passwords do not match.</p>
                )}
              </div>}
            </div>

            {/* Employee Tab Access Permissions */}
            <section className="space-y-3 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
              <div>
                <h3 className="text-sm font-semibold">Employee Tab Access</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Select which dashboard modules this employee can access.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveAccessCategory("general")}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    activeAccessCategory === "general"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  }`}
                >
                  General Tabs ({form.accessTabs.general.length}/{GENERAL_TABS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAccessCategory("accounting")}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    activeAccessCategory === "accounting"
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  }`}
                >
                  Accounting Tabs ({form.accessTabs.accounting.length}/{ACCOUNTING_TABS.length})
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(activeAccessCategory === "general" ? GENERAL_TABS : ACCOUNTING_TABS).map((tab) => {
                  const category = activeAccessCategory;
                  const checked = form.accessTabs[category].includes(tab);

                  return (
                    <label
                      key={tab}
                      className="flex items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2.5 text-sm cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleTabAccess(category, tab)}
                        className="h-4 w-4 accent-blue-600"
                      />
                      <span>{tab}</span>
                    </label>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-200 dark:border-gray-700 pt-3">
                <p className="text-xs text-gray-500">
                  Selected: {form.accessTabs.general.length + form.accessTabs.accounting.length} of {GENERAL_TABS.length + ACCOUNTING_TABS.length} modules
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setForm((previous) => ({
                      ...previous,
                      accessTabs: { general: [], accounting: [] },
                    }))
                  }
                  className="text-xs font-semibold text-red-600 hover:text-red-700"
                >
                  Clear all permissions
                </button>
              </div>
            </section>

{!editing && (
              <ul className="mt-2 space-y-1 text-xs">
                  {passwordRequirements.map(({ label, test }) => (
                    <li key={label} className={test(password) ? "text-green-600" : "text-gray-500"}>
                      {test(password) ? "✓" : "•"} {label}
                    </li>
                  ))}
                </ul>
              )}
            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border px-5 py-2.5"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-white font-semibold disabled:opacity-50"
              >
                {saving ? "Saving..." : editing ? "Save Changes" : "Register Staff"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

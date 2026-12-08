
"use client";

import React, {
  useDeferredValue,
  useMemo,
  useState,
} from "react";

type Staff = {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  joiningDate: string;
  status: "Active" | "Frozen";
};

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

const generateTestData = (): Staff[] =>
  Array.from({ length: 10000 }, (_, i) => ({
    id: `staff-${i + 1}`,
    employeeId: `EMP${String(i + 1).padStart(5, "0")}`,
    name: `Employee ${i + 1}`,
    email: `employee${i + 1}@curate.com`,
    phone: `98765${String(i).padStart(5, "0")}`,
    department: departments[i % departments.length],
    designation: designations[i % designations.length],
    joiningDate: "2025-01-01",
    status: i % 6 === 0 ? "Frozen" : "Active",
  }));

const PAGE_SIZE = 20;

export default function StaffManagement() {
  const [staff, setStaff] = useState<Staff[]>(generateTestData);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [filter, setFilter] = useState("All");
  const [page, setPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Staff | null>(null);

  const emptyForm = {
    name: "",
    email: "",
    phone: "",
    department: "Development",
    designation: "Software Developer",
    joiningDate: new Date().toISOString().slice(0, 10),
  };

  const [form, setForm] = useState(emptyForm);

  const filteredStaff = useMemo(() => {
    const term = deferredSearch.toLowerCase().trim();

    return staff.filter((person) => {
      const matchesSearch =
        !term ||
        person.name.toLowerCase().includes(term) ||
        person.employeeId.toLowerCase().includes(term) ||
        person.email.toLowerCase().includes(term) ||
        person.phone.includes(term);

      const matchesStatus =
        filter === "All" || person.status === filter;

      return matchesSearch && matchesStatus;
    });
  }, [staff, deferredSearch, filter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredStaff.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleStaff = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredStaff.slice(start, start + PAGE_SIZE);
  }, [filteredStaff, currentPage]);

  const activeCount = staff.filter(
    (s) => s.status === "Active"
  ).length;

  const frozenCount = staff.length - activeCount;

  const openRegister = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (person: Staff) => {
    setEditing(person);
    setForm({
      name: person.name,
      email: person.email,
      phone: person.phone,
      department: person.department,
      designation: person.designation,
      joiningDate: person.joiningDate,
    });
    setShowForm(true);
  };

  const saveStaff = (e: React.FormEvent) => {
    e.preventDefault();

    if (editing) {
      setStaff((previous) =>
        previous.map((s) =>
          s.id === editing.id
            ? { ...s, ...form }
            : s
        )
      );
    } else {
      const newStaff: Staff = {
        id: crypto.randomUUID(),
        employeeId: `EMP${Date.now()}`,
        ...form,
        status: "Active",
      };

      setStaff((previous) => [
        newStaff,
        ...previous,
      ]);
      setPage(1);
    }

    setShowForm(false);
  };

  const toggleStatus = (id: string) => {
    setStaff((previous) =>
      previous.map((person) =>
        person.id === id
          ? {
              ...person,
              status:
                person.status === "Active"
                  ? "Frozen"
                  : "Active",
            }
          : person
      )
    );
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

        <button
          onClick={openRegister}
          className="rounded-lg bg-blue-600 px-5 py-3 text-white text-sm font-semibold hover:bg-blue-700"
        >
          + Register New Staff
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: "Total Employees",
            value: staff.length,
          },
          {
            label: "Active Employees",
            value: activeCount,
          },
          {
            label: "Frozen Employees",
            value: frozenCount,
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
          }}
          placeholder="Search name, employee ID, email..."
          className={inputClass}
        />

        <select
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
          className={inputClass}
        >
          <option value="All">All Employees</option>
          <option value="Active">Active</option>
          <option value="Frozen">Frozen</option>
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
            {visibleStaff.map((person) => (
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
                      onClick={() => toggleStatus(person.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold text-white ${
                        person.status === "Active"
                          ? "bg-red-600 hover:bg-red-700"
                          : "bg-green-600 hover:bg-green-700"
                      }`}
                    >
                      {person.status === "Active"
                        ? "Freeze"
                        : "Activate"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {visibleStaff.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="p-10 text-center text-gray-500"
                >
                  No employees found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <p className="text-sm text-gray-500">
          Showing{" "}
          {filteredStaff.length === 0
            ? 0
            : (currentPage - 1) * PAGE_SIZE + 1}
          {" - "}
          {Math.min(
            currentPage * PAGE_SIZE,
            filteredStaff.length
          )}{" "}
          of {filteredStaff.length.toLocaleString("en-IN")}
        </p>

        <div className="flex gap-2">
          <button
            disabled={currentPage === 1}
            onClick={() =>
              setPage((p) => Math.max(1, p - 1))
            }
            className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40"
          >
            Previous
          </button>

          <span className="px-3 py-2 text-sm">
            {currentPage} / {totalPages}
          </span>

          <button
            disabled={currentPage >= totalPages}
            onClick={() =>
              setPage((p) => Math.min(totalPages, p + 1))
            }
            className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40"
          >
            Next
          </button>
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
                  Department *
                </label>
                <select
                  value={form.department}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      department: e.target.value,
                    })
                  }
                  className={inputClass}
                >
                  {departments.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-sm block mb-1">
                  Designation *
                </label>
                <select
                  value={form.designation}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      designation: e.target.value,
                    })
                  }
                  className={inputClass}
                >
                  {designations.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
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
            </div>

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
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-white font-semibold"
              >
                {editing ? "Save Changes" : "Register Staff"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

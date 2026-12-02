"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";

import {
  Search,
  MoreVertical,
  Eye,
  Ban,
  CheckCircle2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAppSelector } from "../store/hooks";

type UserStatus = "Active" | "Inactive" | "Pending";

type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  entries: number;
  purchases: number;
  totalSpentAmount: number;
  winCount: number;
  lossCount: number;
  status: UserStatus;
  joinedDate: string;
};

const statusStyles: Record<UserStatus, string> = {
  Active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Inactive: "bg-rose-50 text-rose-700 ring-rose-600/20",
  Pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
};

export default function UserManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [notice, setNotice] = useState("");
  const [menuPosition, setMenuPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);

  const token = useAppSelector((state) => state.auth.token);

  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    const fetchUsers = async () => {
      if (!token) {
        setApiError("Authentication token not found. Please log in again.");
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setApiError("");

        const response = await axios.get(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/users`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "ngrok-skip-browser-warning": "true",
            },
          },
        );

        console.log("Users API response:", response.data);

        const result = response.data?.data;

        const userList = Array.isArray(result)
          ? result
          : (result?.items ?? result?.users ?? response.data?.users);

        if (!Array.isArray(userList)) {
          setUsers([]);
          setApiError("The users API did not return a valid users array.");
          return;
        }

        const mappedUsers: User[] = userList.map((item: any) => {
          const rawStatus = String(item.status ?? "inactive").toLowerCase();

          const status: UserStatus =
            rawStatus === "active"
              ? "Active"
              : rawStatus === "pending"
                ? "Pending"
                : "Inactive";

          return {
            id: String(item._id ?? item.id ?? ""),
            name:
              item.fullName ??
              item.name ??
              [item.firstName, item.lastName].filter(Boolean).join(" ") ??
              "Unknown User",
            email: item.email ?? "",
            phone: item.phone ?? item.phoneNumber ?? "",
            entries: Number(item.participateCount ?? 0),
            purchases: Number(item.totalPurchases ?? 0),
            totalSpentAmount: Number(item.totalSpentAmount ?? 0),
            winCount: Number(item.winCount ?? 0),
            lossCount: Number(item.lossCount ?? 0),
            status,
            joinedDate: item.createdAt
              ? new Date(item.createdAt).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : "—",
          };
        });

        setUsers(mappedUsers);
      } catch (error: unknown) {
        console.error("Users API error:", error);

        if (axios.isAxiosError(error)) {
          setApiError(
            error.response?.data?.message ||
              error.message ||
              "Failed to load users.",
          );
        } else {
          setApiError("Something went wrong while loading users.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchUsers();
  }, [token]);

  const filteredUsers = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();

    return users.filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search) ||
        user.phone.toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "All" || user.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [users, searchTerm, statusFilter]);

  const activeCount = users.filter((user) => user.status === "Active").length;

  const inactiveCount = users.filter(
    (user) => user.status === "Inactive",
  ).length;

  const pendingCount = users.filter((user) => user.status === "Pending").length;

  function closeNotice() {
    setNotice("");
    setOpenMenuId(null);
    setMenuPosition(null);
  }

  async function toggleStatus(userId: string) {
    const currentUser = users.find((user) => user.id === userId);

    if (!currentUser || currentUser.status === "Pending") return;

    const nextStatus: UserStatus =
      currentUser.status === "Active" ? "Inactive" : "Active";

    try {
      setApiError("");
      setNotice("");

      const response = await axios.put(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/user-status/${userId}`,
        {
          status: nextStatus.toLowerCase(),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        },
      );

      if (response.data?.success === false) {
        throw new Error(
          response.data?.message || "Failed to update user status.",
        );
      }

      setUsers((previousUsers) =>
        previousUsers.map((user) =>
          user.id === userId ? { ...user, status: nextStatus } : user,
        ),
      );

      setSelectedUser((previousUser) =>
        previousUser?.id === userId
          ? { ...previousUser, status: nextStatus }
          : previousUser,
      );

      setOpenMenuId(null);
      setMenuPosition(null);

      setNotice(
        response.data?.message ||
          `${currentUser.name} has been ${nextStatus.toLowerCase()}.`,
      );
    } catch (error: unknown) {
      console.error("Update user status error:", error);

      const message = axios.isAxiosError(error)
        ? error.response?.data?.message || error.message
        : error instanceof Error
          ? error.message
          : "Failed to update user status.";

      setApiError(message);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-[1600px] space-y-6">
        {/* Page heading */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              User Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage users, account status, purchases, and participation.
            </p>
          </div>
        </div>

        {/* Users table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Search and filters */}
          <div className="flex flex-col gap-4 border-b border-slate-200 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                All Users
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                View and manage registered user accounts.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative min-w-0 sm:w-72">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search name, email, phone..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter users by status"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
          </div>

          {/* Responsive table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80">
                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    User
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Total Spent
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Win / Loss
                  </th>
                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Status
                  </th>
                  <th className="px-5 py-4 text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="transition hover:bg-slate-50/80">
                    {/* User info */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-bold text-indigo-700">
                          {user.name
                            .split(" ")
                            .map((part) => part[0])
                            .slice(0, 2)
                            .join("")}
                        </div>

                        <div className="min-w-0">
                          <p className="whitespace-nowrap text-sm font-semibold text-slate-800">
                            {user.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                      ₹{user.totalSpentAmount.toLocaleString("en-IN")}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-emerald-700">
                          {user.winCount}
                        </span>
                        <span className="text-slate-300">/</span>
                        <span className="text-rose-600">{user.lossCount}</span>
                      </div>
                    </td>

                    {/* Status badge */}
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[user.status]}`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {user.status}
                      </span>
                    </td>

                    {/* Vertical three-dot actions menu */}
                    <td className="px-5 py-4">
                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={(event) => {
                            const button = event.currentTarget;
                            const rect = button.getBoundingClientRect();

                            const menuWidth = 192;
                            const menuHeight = 100;
                            const gap = 8;

                            const left = Math.max(
                              8,
                              Math.min(
                                rect.right - menuWidth,
                                window.innerWidth - menuWidth - 8,
                              ),
                            );

                            const openAbove =
                              window.innerHeight - rect.bottom <
                              menuHeight + gap;

                            const top = openAbove
                              ? rect.top - menuHeight - gap
                              : rect.bottom + gap;

                            setMenuPosition({
                              top,
                              left,
                            });

                            setOpenMenuId(
                              openMenuId === user.id ? null : user.id,
                            );
                          }}
                          aria-label={`Actions for ${user.name}`}
                          aria-expanded={openMenuId === user.id}
                          className={`flex h-9 w-9 border-none items-center justify-center rounded-lg border transition ${
                            openMenuId === user.id
                              ? "text-indigo-600"
                              : "text-slate-500 hover:text-indigo-600"
                          }`}
                        >
                          <MoreVertical size={19} />
                        </button>
                      </div>

                      {openMenuId === user.id &&
                        menuPosition &&
                        createPortal(
                          <>
                            <button
                              type="button"
                              aria-label="Close actions menu"
                              onClick={() => setOpenMenuId(null)}
                              className="fixed inset-0 z-[100]"
                            />

                            <div
                              className="fixed z-[101] w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl"
                              style={{
                                top: menuPosition.top,
                                left: menuPosition.left,
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setOpenMenuId(null);
                                }}
                                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
                              >
                                <Eye size={16} />
                                View Details
                              </button>

                              <div className="my-1 border-t border-slate-100" />

                              <button
                                type="button"
                                disabled={user.status === "Pending"}
                                onClick={() => toggleStatus(user.id)}
                                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                  user.status === "Active"
                                    ? "text-rose-600 hover:bg-rose-50"
                                    : "text-emerald-700 hover:bg-emerald-50"
                                }`}
                              >
                                {user.status === "Active" ? (
                                  <Ban size={16} />
                                ) : (
                                  <CheckCircle2 size={16} />
                                )}

                                {user.status === "Active"
                                  ? "Deactivate User"
                                  : "Activate User"}
                              </button>
                            </div>
                          </>,
                          document.body,
                        )}
                    </td>
                  </tr>
                ))}

                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-14 text-center">
                      <div className="flex flex-col items-center">
                        <Search size={28} className="mb-3 text-slate-300" />
                        <p className="text-sm font-semibold text-slate-700">
                          No users found
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          Try changing your search or status filter.
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Table footer */}
          <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-sm text-slate-500">
              Showing{" "}
              <span className="font-semibold text-slate-800">
                {filteredUsers.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-800">
                {users.length}
              </span>{" "}
              users
            </p>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                disabled
                aria-label="Previous page"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={17} />
              </button>

              <button
                type="button"
                aria-current="page"
                className="flex h-8 min-w-8 items-center justify-center rounded-lg bg-indigo-600 px-2 text-sm font-semibold text-white"
              >
                1
              </button>

              <button
                type="button"
                disabled
                aria-label="Next page"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 disabled:cursor-not-allowed"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* User details modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
          onClick={() => setSelectedUser(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-details-title"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 p-5 sm:p-6">
              <div>
                <h2
                  id="user-details-title"
                  className="text-lg font-bold text-slate-900"
                >
                  User Details
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Account information and activity summary.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Close user details"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={19} />
              </button>
            </div>

            <div className="p-5 sm:p-6">
              <div className="mb-6 flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-lg font-bold text-indigo-700">
                  {selectedUser.name
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")}
                </div>

                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-900">
                    {selectedUser.name}
                  </h3>
                  <p className="mt-1 break-all text-sm text-slate-500">
                    {selectedUser.email}
                  </p>
                  <span
                    className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[selectedUser.status]}`}
                  >
                    {selectedUser.status}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <DetailItem label="Phone Number" value={selectedUser.phone} />
                <DetailItem
                  label="Joined Date"
                  value={selectedUser.joinedDate}
                />
                <DetailItem
                  label="Total Entries"
                  value={String(selectedUser.entries)}
                />
                <DetailItem
                  label="Total Purchases"
                  value={String(selectedUser.purchases)}
                />
                <DetailItem
                  label="Total Spent"
                  value={`₹${selectedUser.totalSpentAmount.toLocaleString("en-IN")}`}
                />

                <DetailItem
                  label="Win / Loss"
                  value={`${selectedUser.winCount} / ${selectedUser.lossCount}`}
                />
              </div>

              <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Close
                </button>

                <button
                  type="button"
                  disabled={selectedUser.status === "Pending"}
                  onClick={() => toggleStatus(selectedUser.id)}
                  className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    selectedUser.status === "Active"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-emerald-600 hover:bg-emerald-700"
                  }`}
                >
                  {selectedUser.status === "Active"
                    ? "Deactivate User"
                    : "Activate User"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  title,
  value,
  description,
  icon,
  iconClass,
}: {
  title: string;
  value: number;
  description: string;
  icon: React.ReactNode;
  iconClass: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {value.toLocaleString("en-IN")}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">{description}</p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1.5 break-words text-sm font-semibold text-slate-800">
        {value}
      </p>
    </div>
  );
}

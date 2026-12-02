"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Users,
  UserPlus,
  Search,
  MoreVertical,
  ShieldCheck,
  Pencil,
  Trash2,
  X,
  Check,
  ChevronDown,
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import axios from "axios";
import { useAppSelector } from "../store/hooks";
import { createPortal } from "react-dom";

const permissionOptions = [
  {
    id: "wheel_customization",
    label: "Wheel Customization",
    description: "Manage wheel settings and customization",
  },
  {
    id: "entries",
    label: "Entries",
    description: "Manage entries",
  },
  {
    id: "winners",
    label: "Winners",
    description: "Manage winners",
  },
  {
    id: "live_rooms",
    label: "Live Rooms",
    description: "Manage live and upcoming rooms",
  },
  {
    id: "chat",
    label: "Chat",
    description: "Manage chat",
  },
  {
    id: "users",
    label: "User Management",
    description: "Manage users",
  },
  {
    id: "cms",
    label: "Content Management",
    description: "Manage website content and policies",
  },
  {
    id: "faq",
    label: "FAQ",
    description: "Manage FAQs",
  },
  {
    id: "contact_us",
    label: "Contact Us",
    description: "Manage contact requests",
  },
  {
    id: "reports",
    label: "Reports",
    description: "View reports and analytics",
  },
];

type Permission = (typeof permissionOptions)[number]["id"];
type MemberStatus = "Active" | "Inactive";

type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  permissions: Permission[];
  status: MemberStatus;
};

const allPermissions = permissionOptions.map((item) => item.id);

const rolePresets: Record<string, Permission[]> = {
  Admin: allPermissions,
  "Wheel Manager": ["wheel_customization"],
  "User Manager": ["users"],
  "Content Manager": ["cms"],
  "Report Manager": ["reports", "winners"],
  "Custom Role": [],
};

const initialMembers: TeamMember[] = [
  {
    id: 1,
    name: "Rahul Sharma",
    email: "rahul@example.com",
    role: "Wheel Manager",
    permissions: ["wheel"],
    status: "Active",
  },
  {
    id: 2,
    name: "Priya Patel",
    email: "priya@example.com",
    role: "User Manager",
    permissions: ["users"],
    status: "Active",
  },
  {
    id: 3,
    name: "Amit Verma",
    email: "amit@example.com",
    role: "Report Manager",
    permissions: ["dashboard", "reports", "winloss"],
    status: "Inactive",
  },
];

const emptyForm = {
  name: "",
  email: "",
  role: "Wheel Manager",
  permissions: ["wheel_customization"] as Permission[],
  status: "Active" as MemberStatus,
};

export default function TeamPermissions() {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState(null);

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [totalMembers, setTotalMembers] = useState(0);
  const [error, setError] = useState("");

  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
  const token = useAppSelector((state) => state.auth.token);

  const activeCount = members.filter(
    (member) => member.status === "Active",
  ).length;

  const inactiveCount = members.filter(
    (member) => member.status === "Inactive",
  ).length;

  const filteredMembers = members.filter((member) =>
    `${member.name} ${member.email} ${member.role}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      permissions: ["wheel_customization"],
    });
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (member: TeamMember) => {
    setEditingId(member.id);
    setError("");
    setMenuId(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setError("");
  };

  const updateRole = (role: string) => {
    setForm((prev) => ({
      ...prev,
      role,
      permissions: [...rolePresets[role]],
    }));
  };

  const togglePermission = (permission: Permission) => {
    setForm((prev) => {
      const exists = prev.permissions.includes(permission);

      const permissions = exists
        ? prev.permissions.filter((item) => item !== permission)
        : [...prev.permissions, permission];

      return {
        ...prev,
        permissions,
        role:
          Object.keys(rolePresets).find((role) => {
            const preset = rolePresets[role];
            return (
              preset.length === permissions.length &&
              preset.every((item) => permissions.includes(item))
            );
          }) ?? "Custom Role",
      };
    });
  };

  const fetchTeamMembers = useCallback(async () => {
    if (!API_URL || !token) {
      setError(
        !API_URL
          ? "API URL is not configured."
          : "Authentication token is missing.",
      );
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      const response = await axios.get(`${API_URL}/team-members`, {
        params: {
          page: 1,
          limit: 10,
        },
        headers: {
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true",
        },
      });

      const result = response.data?.data;
      const items = result?.items ?? [];

      const mappedMembers: TeamMember[] = items.map((item: any) => {
        const permissions: Permission[] = (item.permissions ?? [])
          .map((permission: any) => permission.module)
          .filter((module: string): module is Permission =>
            permissionOptions.some((option) => option.id === module),
          );

        const role =
          Object.keys(rolePresets).find((roleName) => {
            const preset = rolePresets[roleName];

            return (
              preset.length === permissions.length &&
              preset.every((permission) => permissions.includes(permission))
            );
          }) ?? "Custom Role";

        return {
          id: String(item._id ?? item.id),
          name: item.fullName ?? "",
          email: item.email ?? "",
          role,
          permissions,
          status:
            String(item.status).toLowerCase() === "active"
              ? "Active"
              : "Inactive",
        };
      });

      setMembers(mappedMembers);
      setTotalMembers(result?.pagination?.total ?? mappedMembers.length);
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? (err.response?.data?.message ?? "Failed to load team members.")
          : "Failed to load team members.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [API_URL, token]);

  useEffect(() => {
    fetchTeamMembers();
  }, [fetchTeamMembers]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim() || !form.email.trim()) {
      setError("Please enter the team member's name and email.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!form.permissions.length) {
      setError("Please select at least one permission.");
      return;
    }

    if (!API_URL) {
      setError("API URL is not configured.");
      return;
    }

    if (!token) {
      setError("Authentication token is missing. Please log in again.");
      return;
    }

    // Edit functionality is not connected to an API yet.
    if (editingId !== null) {
      setError("Edit API integration has not been added yet.");
      return;
    }

    const payload = {
      fullName: form.name.trim(),
      email: form.email.trim(),
      permissions: form.permissions,
    };

    setIsSubmitting(true);

    try {
      const response = await axios.post(`${API_URL}/team-members`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        },
      });

      if (response.data?.success === false) {
        throw new Error(
          response.data?.message || "Failed to create team member.",
        );
      }

      await fetchTeamMembers();
      closeModal();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Failed to create team member. Please try again.",
        );
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleStatus = async (id: string) => {
    if (!API_URL) {
      setError("API URL is not configured.");
      return;
    }

    if (!token) {
      setError("Authentication token is missing. Please log in again.");
      return;
    }

    const member = members.find((item) => item.id === id);

    if (!member) return;

    try {
      setError("");
      setMenuId(null);
      setDeletingId(null);

      const response = await axios.put(
        `${API_URL}/user-status/${id}`,
        {
          status: member.status === "Active" ? "inactive" : "active",
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "true",
          },
        },
      );

      if (response.data?.success === false) {
        throw new Error(
          response.data?.message || "Failed to update member status.",
        );
      }

      await fetchTeamMembers();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Failed to update member status. Please try again.",
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while updating status.",
        );
      }
    }
  };

  const deleteMember = async (id: string) => {
    if (!API_URL) {
      setError("API URL is not configured.");
      return;
    }

    if (!token) {
      setError("Authentication token is missing. Please log in again.");
      return;
    }

    try {
      setDeletingId(id);
      setError("");
      setMenuId(null);

      const response = await axios.delete(`${API_URL}/team-members/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true",
        },
      });

      if (response.data?.success === false) {
        throw new Error(
          response.data?.message || "Failed to delete team member.",
        );
      }

      // Refresh the list after successful deletion
      await fetchTeamMembers();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Failed to delete team member. Please try again.",
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while deleting the member.",
        );
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <div className="mx-auto max-w-[1500px] space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
            Team Members & Permissions
          </h1>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <UserPlus size={18} />
            Add Team Member
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Team Members"
            value={members.length}
            icon={<Users size={21} />}
            color="bg-indigo-50 text-indigo-600"
          />
          <StatCard
            title="Active Members"
            value={activeCount}
            icon={<CheckCircle2 size={21} />}
            color="bg-emerald-50 text-emerald-600"
          />
          <StatCard
            title="Inactive Members"
            value={inactiveCount}
            icon={<XCircle size={21} />}
            color="bg-rose-50 text-rose-600"
          />
        </div>

        {/* Members table */}
        <div className="overflow-visible rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                All Team Members
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Assign roles and manage section-level access.
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search members..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-gray-50">
                <tr className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-4">Team Member</th>
                  <th className="px-5 py-4">Role</th>
                  <th className="px-5 py-4">Permissions</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-center">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredMembers.map((member) => (
                  <tr
                    key={member.id}
                    className="transition hover:bg-gray-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                          {member.name
                            .split(" ")
                            .map((part) => part[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">
                            {member.name}
                          </p>
                          <p className="mt-1 text-sm text-gray-500">
                            {member.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                        <ShieldCheck size={14} />
                        {member.role}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex max-w-[320px] flex-wrap items-center gap-2">
                        {member.permissions.length === 0 ? (
                          <span className="text-sm italic text-gray-400">
                            No permissions assigned
                          </span>
                        ) : (
                          <>
                            {member.permissions
                              .slice(0, 3)
                              .map((permission) => {
                                const option = permissionOptions.find(
                                  (item) => item.id === permission,
                                );

                                return (
                                  <span
                                    key={permission}
                                    title={option?.description ?? permission}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-100 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700"
                                  >
                                    <ShieldCheck
                                      size={13}
                                      className="shrink-0"
                                    />
                                    <span>{option?.label ?? permission}</span>
                                  </span>
                                );
                              })}

                            {member.permissions.length > 3 && (
                              <span
                                title={member.permissions
                                  .slice(3)
                                  .map(
                                    (permission) =>
                                      permissionOptions.find(
                                        (item) => item.id === permission,
                                      )?.label ?? permission,
                                  )
                                  .join(", ")}
                                className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-100 px-2.5 py-1.5 text-xs font-semibold text-gray-600"
                              >
                                +{member.permissions.length - 3} more
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                          member.status === "Active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            member.status === "Active"
                              ? "bg-emerald-500"
                              : "bg-gray-400"
                          }`}
                        />
                        {member.status}
                      </span>
                    </td>

                    
<td className="px-5 py-4 text-center">
  <div className="flex justify-center">
    <button
      type="button"
      onClick={(e) => {
        if (menuId === member.id) {
          setMenuId(null);
          setMenuPosition(null);
          return;
        }

        const rect = e.currentTarget.getBoundingClientRect();
        const menuHeight = 170;
        const spaceBelow = window.innerHeight - rect.bottom;
        const openBelow = spaceBelow >= menuHeight + 12;

        setMenuPosition({
          top: openBelow
            ? rect.bottom + 8
            : Math.max(8, rect.top - menuHeight - 8),
          right: Math.max(
            8,
            window.innerWidth - rect.right
          ),
        });

        setMenuId(member.id);
      }}
      aria-label={`Actions for ${member.name}`}
      aria-expanded={menuId === member.id}
      className={`inline-flex h-9 w-9 items-center justify-center
        rounded-lg border transition-all duration-200
        focus:outline-none focus:ring-2 focus:ring-indigo-500/30
        ${
          menuId === member.id
            ? "border-indigo-200 bg-indigo-50 text-indigo-600"
            : "border-transparent text-gray-500 hover:border-gray-200 hover:bg-gray-100 hover:text-gray-900"
        }`}
    >
      <MoreVertical size={19} />
    </button>
  </div>

  {menuId === member.id &&
    menuPosition &&
    createPortal(
      <>
        {/* Click outside to close */}
        <button
          type="button"
          aria-label="Close actions menu"
          className="fixed inset-0 z-[9998] cursor-default"
          onClick={() => {
            setMenuId(null);
            setMenuPosition(null);
          }}
        />

        {/* Dropdown menu */}
        <div
          style={{
            position: "fixed",
            top: menuPosition.top,
            right: menuPosition.right,
          }}
          className="z-[9999] w-52 overflow-hidden rounded-xl
            border border-gray-200 bg-white p-1.5 text-left
            shadow-xl shadow-gray-900/10 ring-1 ring-black/[0.02]"
        >
          <button
            type="button"
            onClick={() => {
              setMenuId(null);
              setMenuPosition(null);
              openEditModal(member);
            }}
            className="flex w-full items-center gap-3 rounded-lg
              px-3 py-2.5 text-sm font-medium text-gray-700
              transition-colors hover:bg-indigo-50 hover:text-indigo-700"
          >
            <Pencil size={16} className="shrink-0" />
            <span>Edit member</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMenuId(null);
              setMenuPosition(null);
              toggleStatus(member.id);
            }}
            className="flex w-full items-center gap-3 rounded-lg
              px-3 py-2.5 text-sm font-medium text-gray-700
              transition-colors hover:bg-amber-50 hover:text-amber-700"
          >
            {member.status === "Active" ? (
              <XCircle size={16} className="shrink-0" />
            ) : (
              <CheckCircle2 size={16} className="shrink-0" />
            )}

            <span>
              {member.status === "Active"
                ? "Deactivate"
                : "Activate"}
            </span>
          </button>

          <div className="my-1.5 border-t border-gray-100" />

          <button
            type="button"
            onClick={() => {
              setMenuId(null);
              setMenuPosition(null);
              deleteMember(member.id);
            }}
            disabled={deletingId === member.id}
            className="flex w-full items-center gap-3 rounded-lg
              px-3 py-2.5 text-sm font-medium text-red-600
              transition-colors hover:bg-red-50
              disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 size={16} className="shrink-0" />

            <span>
              {deletingId === member.id
                ? "Removing..."
                : "Remove member"}
            </span>
          </button>
        </div>
      </>,
      document.body
    )}
</td>

                  </tr>
                ))}

                {filteredMembers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-16 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                        <Users size={23} />
                      </div>
                      <p className="mt-3 font-semibold text-gray-800">
                        No team members found
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        Try a different search or add a new team member.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-gray-100 px-5 py-4 text-sm text-gray-500">
            Showing {filteredMembers.length} of {totalMembers} team members
          </div>
        </div>

        {/* Create / Edit modal */}
        {modalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-3 backdrop-blur-[2px] sm:p-6"
            onClick={closeModal}
          >
            <div
              className="flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal header */}
              <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    {editingId ? "Edit Team Member" : "Create Team Member"}
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Set up the member's account and access permissions.
                  </p>
                </div>

                <button
                  onClick={closeModal}
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="overflow-y-auto">
                <div className="space-y-6 p-5 sm:p-6">
                  {/* Basic information */}
                  <div>
                    <h3 className="mb-4 text-sm font-bold text-gray-900">
                      Basic Information
                    </h3>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Full Name
                        </label>
                        <input
                          required
                          value={form.name}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              name: e.target.value,
                            }))
                          }
                          placeholder="Enter full name"
                          className="w-full rounded-xl border border-gray-200 px-3.5 py-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail
                            size={17}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                          />
                          <input
                            required
                            type="email"
                            value={form.email}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                email: e.target.value,
                              }))
                            }
                            placeholder="name@example.com"
                            className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Role */}
                  <div>
                    <h3 className="mb-3 text-sm font-bold text-gray-900">
                      Assign Role
                    </h3>

                    <div className="relative">
                      <select
                        value={form.role}
                        onChange={(e) => updateRole(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-gray-200 bg-white px-4 py-3 pr-10 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                      >
                        {Object.keys(rolePresets).map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={18}
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                    </div>

                    <p className="mt-2 text-xs text-gray-500">
                      Selecting a predefined role automatically selects its
                      permissions. You can customize them below.
                    </p>
                  </div>

                  {/* Permissions */}
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-gray-900">
                          Page Permissions
                        </h3>
                        <p className="mt-1 text-xs text-gray-500">
                          Choose which admin sections this member can access.
                        </p>
                      </div>

                      <span className="shrink-0 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
                        {form.permissions.length} selected
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {permissionOptions.map((permission) => {
                        const checked = form.permissions.includes(
                          permission.id,
                        );

                        return (
                          <label
                            key={permission.id}
                            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                              checked
                                ? "border-indigo-300 bg-indigo-50/70"
                                : "border-gray-200 bg-white hover:border-gray-300"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePermission(permission.id)}
                              className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-600"
                            />

                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold text-gray-800">
                                {permission.label}
                              </span>
                              <span className="mt-1 block text-xs leading-5 text-gray-500">
                                {permission.description}
                              </span>
                            </span>

                            {checked && (
                              <Check
                                size={16}
                                className="mt-0.5 shrink-0 text-indigo-600"
                              />
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Status */}
                  <div>
                    <h3 className="mb-3 text-sm font-bold text-gray-900">
                      Account Status
                    </h3>

                    <div className="flex flex-col gap-3 sm:flex-row">
                      {(["Active", "Inactive"] as MemberStatus[]).map(
                        (status) => (
                          <label
                            key={status}
                            className={`flex flex-1 cursor-pointer items-center gap-3 rounded-xl border p-3.5 ${
                              form.status === status
                                ? "border-indigo-300 bg-indigo-50/70"
                                : "border-gray-200"
                            }`}
                          >
                            <input
                              type="radio"
                              name="memberStatus"
                              checked={form.status === status}
                              onChange={() =>
                                setForm((prev) => ({ ...prev, status }))
                              }
                              className="h-4 w-4 accent-indigo-600"
                            />
                            <span>
                              <span className="block text-sm font-semibold text-gray-800">
                                {status}
                              </span>
                              <span className="mt-1 block text-xs text-gray-500">
                                {status === "Active"
                                  ? "Member account is enabled"
                                  : "Member account is disabled"}
                              </span>
                            </span>
                          </label>
                        ),
                      )}
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                      {error}
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-100 bg-gray-50/70 px-5 py-4 sm:flex-row sm:px-6">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Check size={17} />

                    {isSubmitting
                      ? "Creating..."
                      : editingId
                        ? "Save Changes"
                        : "Create Member"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}
        >
          {icon}
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold tracking-tight text-gray-900">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

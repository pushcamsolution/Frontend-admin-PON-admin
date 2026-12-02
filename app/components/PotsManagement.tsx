"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode, MouseEvent } from "react";
import {
  Plus,
  Search,
  X,
  Database,
  CheckCircle2,
  CircleX,
  ImagePlus,
  MoreVertical,
} from "lucide-react";
import { useAppSelector } from "../store/hooks";
import { apiService } from "../lib/apiService";
import { createPortal } from "react-dom";
type Pot = {
  id: string;
  title: string;
  image: string;
  status: "Active" | "Inactive";
};

type ApiPot = {
  id?: string;
  _id?: string;
  title?: string;
  imageUrl?: string;
  status?: string;
};

const ALLOWED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/svg+xml",
  "image/gif",
  "image/webp",
  "image/apng",
];

export default function PotsManagement() {
  const token = useAppSelector((state) => state.auth.token);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");
  const [pots, setPots] = useState<Pot[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    title: "",
    image: "",
  });
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [openActionId, setOpenActionId] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState({
    top: 0,
    left: 0,
  });

  const activeCount = pots.filter((pot) => pot.status === "Active").length;

  const inactiveCount = pots.length - activeCount;

  const filteredPots = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return pots.filter((pot) => {
      const matchesSearch =
        pot.title.toLowerCase().includes(searchTerm) ||
        pot.id.toLowerCase().includes(searchTerm);

      const matchesStatus = filter === "All" || pot.status === filter;

      return matchesSearch && matchesStatus;
    });
  }, [pots, search, filter]);

  const getErrorMessage = (err: unknown, fallback: string) => {
    const apiError = err as {
      message?: string;
      data?: { message?: string };
      response?: { data?: { message?: string } };
    };

    return (
      apiError.data?.message ??
      apiError.response?.data?.message ??
      apiError.message ??
      fallback
    );
  };

  const fetchPots = useCallback(async () => {
    if (!token) {
      setPots([]);
      return;
    }

    try {
      setFetching(true);
      setError("");

      const response = await apiService.get("/pot-images", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const items: ApiPot[] = response.data?.items ?? [];

      const formattedPots: Pot[] = items.map((item) => ({
        id: String(item.id ?? item._id ?? ""),
        title: item.title ?? "Untitled Pot",
        image: item.imageUrl ?? "",
        status:
          String(item.status).toLowerCase() === "inactive"
            ? "Inactive"
            : "Active",
      }));

      setPots(formattedPots);
    } catch (err: unknown) {
      console.error("Fetch pots API error:", err);
      setError(getErrorMessage(err, "Failed to fetch pots. Please try again."));
    } finally {
      setFetching(false);
    }
  }, [token]);

  useEffect(() => {
    void fetchPots();
  }, [fetchPots]);

  function resetForm() {
    setSelectedFile(null);
    setForm({
      title: "",
      image: "",
    });
    setError("");
  }

  function openAddModal() {
    resetForm();
    setModalOpen(true);
  }

  function closeModal() {
    if (loading) return;

    setModalOpen(false);
    resetForm();
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;

    setError("");

    if (!file) {
      setSelectedFile(null);
      setForm((previous) => ({ ...previous, image: "" }));
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setSelectedFile(null);
      setForm((previous) => ({ ...previous, image: "" }));
      e.target.value = "";
      setError("Unsupported image format. Please select a valid image.");
      return;
    }

    // Keep the original File object for binary upload.
    setSelectedFile(file);

    // FileReader is used only to display a local preview.
    const reader = new FileReader();

    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setForm((previous) => ({
          ...previous,
          image: reader.result as string,
        }));
      }
    };

    reader.onerror = () => {
      setError("Failed to read image. Please try again.");
    };

    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const title = form.title.trim();

    if (!title) {
      setError("Pot title is required.");
      return;
    }

    if (!token) {
      setError("Please login first to add a pot.");
      return;
    }

    if (!selectedFile) {
      setError("Please select a pot image.");
      return;
    }

    const duplicate = pots.some(
      (pot) => pot.title.toLowerCase() === title.toLowerCase(),
    );

    if (duplicate) {
      setError("A pot with this title already exists.");
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append("title", title);
      formData.append("image", selectedFile);

      // Do not manually set Content-Type.
      // Axios will set multipart/form-data with its boundary.
      await apiService.post("/pot-images", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // Fetch the saved pot from the API so imageUrl and ID
      // come from the backend's actual response.
      await fetchPots();

      setModalOpen(false);
      resetForm();
    } catch (err: unknown) {
      console.error("Add pot API error:", err);
      setError(getErrorMessage(err, "Failed to add pot. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  async function changeStatus(id: string) {
    if (!token || updatingStatusId !== null) {
      if (!token) {
        setError("Please login first to change pot status.");
      }
      return;
    }

    const pot = pots.find((item) => item.id === id);

    if (!pot || pot.status === "Active") {
      setOpenActionId(null);
      return;
    }

    try {
      setUpdatingStatusId(id);
      setOpenActionId(null);
      setError("");

      await apiService.put(
        `/pot-images/${id}/status`,
        { status: "active" },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      // Update the UI without fetching the entire list again.
      setPots((previousPots) =>
        previousPots.map((item) => ({
          ...item,
          status: item.id === id ? "Active" : "Inactive",
        })),
      );
    } catch (err: unknown) {
      console.error("Activate pot API error:", err);

      setError(
        getErrorMessage(err, "Failed to activate pot. Please try again."),
      );
    } finally {
      setUpdatingStatusId(null);
    }
  }

  function handleActionMenu(
    event: MouseEvent<HTMLButtonElement>,
    potId: string,
  ) {
    if (openActionId === potId) {
      setOpenActionId(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();

    const menuWidth = 160;
    const menuHeight = 100;
    const spaceBelow = window.innerHeight - rect.bottom;

    const top =
      spaceBelow < menuHeight + 8 ? rect.top - menuHeight - 4 : rect.bottom + 4;

    const left = Math.max(
      8,
      Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8),
    );

    setMenuPosition({ top, left });
    setOpenActionId(potId);
  }

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pots Management</h1>
          <p className="mt-1 text-sm text-slate-500">
            Add and manage pots displayed on the user side.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <Plus size={18} />
          Add New Pot
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Pots"
          value={pots.length}
          icon={<Database size={22} />}
          color="bg-indigo-50 text-indigo-600"
        />

        <StatCard
          label="Active Pots"
          value={activeCount}
          icon={<CheckCircle2 size={22} />}
          color="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          label="Inactive Pots"
          value={inactiveCount}
          icon={<CircleX size={22} />}
          color="bg-rose-50 text-rose-600"
        />
      </div>

      {/* Pots list */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-slate-900">All Pots</h2>
            <p className="mt-1 text-xs text-slate-500">
              Manage pot details and availability.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-3 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search pots..."
                className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 sm:w-52"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        {error && !modalOpen && (
          <p className="px-5 py-3 text-sm text-rose-600">{error}</p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">Pot Image</th>
                <th className="px-5 py-4">Pot Title</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>

            <tbody>
              {fetching ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    Loading pots...
                  </td>
                </tr>
              ) : filteredPots.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    No pots found.
                  </td>
                </tr>
              ) : (
                filteredPots.map((pot) => (
                  <tr
                    key={pot.id}
                    className="border-t border-slate-100 transition hover:bg-slate-50"
                  >
                    {/* Pot Image */}
                    <td className="px-5 py-4">
                      <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                        {pot.image ? (
                          <img
                            src={pot.image}
                            alt={pot.title}
                            className="h-12 w-12 object-contain"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <ImagePlus size={20} className="text-slate-400" />
                        )}
                      </div>
                    </td>

                    {/* Pot Title */}
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {pot.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        ID: {pot.id}
                      </p>
                    </td>

                    {/* Status */}
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                          pot.status === "Active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            pot.status === "Active"
                              ? "bg-emerald-500"
                              : "bg-slate-400"
                          }`}
                        />
                        {pot.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={(event) => handleActionMenu(event, pot.id)}
                        disabled={updatingStatusId !== null}
                        aria-label={`Actions for ${pot.title}`}
                        aria-expanded={openActionId === pot.id}
                        className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                      >
                        <MoreVertical size={20} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
          Showing {filteredPots.length} of {pots.length} pots
        </div>
      </div>

      {/* Add pot modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[10002] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Add New Pot
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the pot details below.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={loading}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Pot Name *
                </label>

                <input
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm((previous) => ({
                      ...previous,
                      title: e.target.value,
                    }))
                  }
                  placeholder="Enter pot name"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Pot Image *
                </label>

                <div className="relative">
                  <ImagePlus
                    size={18}
                    className="absolute left-3 top-3 text-slate-400"
                  />

                  <input
                    type="file"
                    accept={ALLOWED_IMAGE_TYPES.join(",")}
                    required
                    onChange={handleFileChange}
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm"
                  />
                </div>

                <p className="mt-1 text-xs text-slate-400">
                  PNG, JPG, JPEG, SVG, GIF, WebP, or APNG.
                </p>
              </div>

              {form.image && (
                <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <img
                    src={form.image}
                    alt="Pot preview"
                    className="h-14 w-14 object-contain"
                  />

                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-700">
                      Image preview
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {selectedFile?.name}
                    </p>
                  </div>
                </div>
              )}

              {error && <p className="text-sm text-rose-600">{error}</p>}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={loading}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Uploading..." : "Add Pot"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {openActionId &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed z-[10050] w-40 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
            style={{
              top: menuPosition.top,
              left: menuPosition.left,
            }}
          >
            <button
              type="button"
              onClick={() => {
                void changeStatus(openActionId);
              }}
              disabled={
                updatingStatusId !== null ||
                pots.find((pot) => pot.id === openActionId)?.status === "Active"
              }
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-emerald-700 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCircle2 size={16} />
              Set Active
            </button>

            {updatingStatusId === openActionId && (
              <p className="px-3 py-2 text-xs text-slate-500">Updating...</p>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: ReactNode;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div
        className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}
      >
        {icon}
      </div>

      <p className="mt-4 text-sm text-slate-500">{label}</p>
      <h3 className="mt-1 text-2xl font-bold text-slate-900">{value}</h3>
    </div>
  );
}

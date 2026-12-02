"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { FileText, Save, LoaderCircle } from "lucide-react";
import { useAppSelector } from "../store/hooks";

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const contentTypes = [
  { label: "Privacy Policy", value: "policy" },
  { label: "About Us", value: "information" },
  { label: "Terms of Service", value: "terms" },
  { label: "FAQ", value: "faq" },
  { label: "Contact Us", value: "contact" },
  { label: "Refund Policy", value: "refund_policy" },
];

export default function ContentPolicies() {
  const token = useAppSelector((state) => state.auth.token);

  const [type, setType] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    // Clear the previous editor content when changing types.
    setDescription("");
    setMessage("");
    setError("");
  }, [type]);

  async function saveContent() {
    if (!type) {
      setError("Please select a content type.");
      setMessage("");
      return;
    }

    if (!token) {
      setError("Authentication token not found. Please log in again.");
      setMessage("");
      return;
    }

    if (!description.trim()) {
      setError("Please enter the content before saving.");
      setMessage("");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await axios.put(
        `${API_URL}/cms/${type}`,
        {
          description: description.trim(),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        },
      );

      if (response.data?.success === false) {
        throw new Error(response.data?.message || "Unable to save content.");
      }

      // Clear content and reset dropdown to Terms of Service
      setDescription("");
      setType("");
      setMessage(response.data?.message || "CMS updated successfully.");

      setTimeout(() => {
        setMessage("");
      }, 3000);
    } catch (err: unknown) {
      setMessage("");

      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message || err.message
          : err instanceof Error
            ? err.message
            : "Unable to save content.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Content & Policies
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your platform information and policy content.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
            <FileText size={22} />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900">Edit Content</h2>
            <p className="text-sm text-slate-500">
              Select a section and update its content.
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Content Type
            </label>

            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 sm:max-w-md"
            >
              <option value="" disabled>
                Select Content Type
              </option>

              {contentTypes.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Description / Content
            </label>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Enter content..."
              rows={10}
              className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />
          </div>

          {message && (
            <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
              {message}
            </p>
          )}

          {error && (
            <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={saveContent}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

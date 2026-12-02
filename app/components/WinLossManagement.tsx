"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  Trophy,
  TrendingUp,
  TrendingDown,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Loader2,
  XCircle,
  CheckCircle2,
  CalendarDays,
} from "lucide-react";
import { useAppSelector } from "../store/hooks";

type WinLossRecord = {
  _id?: string;
  id?: string;
  userId?: string;
  user?: any;
  fullName?: string;
  name?: string;
  email?: string;
  wheelId?: string;
  wheelName?: string;
  result?: string;
  amount?: number;
  prize?: number;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
};

export default function WinLossManagement() {
  const token = useAppSelector((state) => state.auth.token);

  const [records, setRecords] = useState<WinLossRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [wheelId, setWheelId] = useState("");
  const [result, setResult] = useState("");
  const [search, setSearch] = useState("");

  const [appliedFilters, setAppliedFilters] = useState({
    wheelId: "",
    result: "",
    search: "",
  });

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);

  const fetchWinLoss = async () => {
    try {
      setLoading(true);
      setError("");

      if (!token) {
        setError("Authentication token not found. Please log in again.");
        return;
      }

      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/win-loss`,
        {
          params: {
            ...(appliedFilters.wheelId && {
              wheelId: appliedFilters.wheelId,
            }),
            ...(appliedFilters.result && {
              result: appliedFilters.result,
            }),
            ...(appliedFilters.search && {
              search: appliedFilters.search,
            }),
            page,
            limit,
          },
          headers: {
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "true",
          },
        },
      );

      console.log("Win/Loss API response:", response.data);

      const data = response.data?.data ?? response.data;

      const items =
        data?.results ??
        data?.items ??
        data?.records ??
        data?.winLoss ??
        data?.winLossRecords ??
        (Array.isArray(data) ? data : []);

      setRecords(Array.isArray(items) ? items : []);

      const total =
        data?.pagination?.total ??
        data?.pagination?.totalRecords ??
        data?.totalRecords ??
        data?.total ??
        data?.totalCount ??
        items.length;

      setTotalRecords(Number(total) || 0);
    } catch (err: unknown) {
      console.error("Win/Loss API error:", err);

      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to fetch Win/Loss records.",
        );
      } else {
        setError("Something went wrong. Please try again.");
      }

      setRecords([]);
      setTotalRecords(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWinLoss();
  }, [token, appliedFilters, page, limit]);

  const handleSearch = () => {
    setPage(1);
    setAppliedFilters({
      wheelId: wheelId.trim(),
      result,
      search: search.trim(),
    });
  };

  const handleReset = () => {
    setWheelId("");
    setResult("");
    setSearch("");
    setPage(1);
    setAppliedFilters({
      wheelId: "",
      result: "",
      search: "",
    });
  };

  const totalPages = Math.max(1, Math.ceil(totalRecords / limit));

  const wins = records.filter(
    (item) => item.result?.toLowerCase() === "win",
  ).length;

  const losses = records.filter(
    (item) => item.result?.toLowerCase() === "loss",
  ).length;

  const getUserName = (item: WinLossRecord) =>
    item.fullName ||
    item.user?.fullName ||
    item.user?.name ||
    item.user?.username ||
    item.name ||
    "Unknown User";

  const getWheelName = (item: WinLossRecord) =>
    item.title ||
    "—";

  const getAmount = (item: WinLossRecord) =>
    item.totalAmount;

  const formatDate = (date?: string) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatCurrency = (amount: any) => {
    if (amount === undefined || amount === null) return "—";

    return `₹${Number(amount).toLocaleString("en-IN")}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Win / Loss Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor and manage all wheel game results.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Trophy size={23} />
          </div>

          <p className="mt-4 text-sm text-slate-500">Total Records</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            {totalRecords.toLocaleString("en-IN")}
          </h2>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <TrendingUp size={23} />
          </div>

          <p className="mt-4 text-sm text-slate-500">Total Winners</p>
          <h2 className="mt-1 text-2xl font-bold text-emerald-600">{wins}</h2>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <TrendingDown size={23} />
          </div>

          <p className="mt-4 text-sm text-slate-500">Total Losers</p>
          <h2 className="mt-1 text-2xl font-bold text-rose-600">{losses}</h2>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="font-semibold text-slate-900">Search & Filters</h2>
          <p className="mt-1 text-xs text-slate-500">
            Filter records by wheel, result or user information.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {/* Search */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Search
            </label>

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-3 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSearch();
                }}
                placeholder="Search records..."
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          {/* Wheel ID */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Wheel ID
            </label>

            <input
              value={wheelId}
              onChange={(e) => setWheelId(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSearch();
              }}
              placeholder="Enter wheel ID"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {/* Result */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Result
            </label>

            <select
              value={result}
              onChange={(e) => setResult(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">All Results</option>
              <option value="win">Win</option>
              <option value="loss">Loss</option>
            </select>
          </div>

          {/* Buttons */}
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={handleSearch}
              disabled={loading}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Search size={16} />
              Apply
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              <XCircle size={16} />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Records Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="font-semibold text-slate-900">Win / Loss Records</h2>
            <p className="mt-1 text-xs text-slate-500">
              Showing {records.length} of {totalRecords} records
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span>Show</span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 outline-none"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>entries</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4 font-semibold">User</th>
                <th className="px-5 py-4 font-semibold">Wheel</th>
                <th className="px-5 py-4 font-semibold">Result</th>
                <th className="px-5 py-4 font-semibold">Amount</th>
                <th className="px-5 py-4 font-semibold">Date & Time</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center">
                    <Loader2
                      size={28}
                      className="mx-auto animate-spin text-indigo-600"
                    />
                    <p className="mt-3 text-sm text-slate-500">
                      Loading Win / Loss records...
                    </p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center">
                    <XCircle size={30} className="mx-auto text-rose-500" />
                    <p className="mt-3 text-sm text-rose-600">{error}</p>
                    <button
                      onClick={fetchWinLoss}
                      className="mt-3 text-sm font-semibold text-indigo-600 hover:underline"
                    >
                      Try again
                    </button>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center">
                    <CheckCircle2
                      size={30}
                      className="mx-auto text-slate-300"
                    />
                    <p className="mt-3 font-medium text-slate-700">
                      No records found
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Try changing your search or filters.
                    </p>
                  </td>
                </tr>
              ) : (
                records.map((item, index) => {
                  const isWin = item.result?.toLowerCase() === "win";

                  return (
                    <tr
                      key={item._id || item.id || index}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {getUserName(item)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-700">
                          {getWheelName(item)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                            isWin
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {isWin ? (
                            <TrendingUp size={14} />
                          ) : (
                            <TrendingDown size={14} />
                          )}
                          {item.result}
                        </span>
                      </td>

                      <td className="px-5 py-4 font-semibold text-slate-700">
                        {formatCurrency(getAmount(item))}
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-2">
                          <CalendarDays size={14} />
                          {formatDate(item.createdAt || item.updatedAt)}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-5">
          <p className="text-xs text-slate-500">
            Page {page} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

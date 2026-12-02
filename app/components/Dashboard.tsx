"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  LayoutDashboard,
  Users,
  Database,
  Trophy,
  BarChart3,
  ShieldCheck,
  FileText,
  Search,
  IndianRupee,
  Menu,
  X,
  ChevronRight,
  CircleDollarSign,
  Activity,
  UserRound,
  CheckCircle2,
  LifeBuoy,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "../store/hooks";
import UserManagement from "./UserManagement";
import ContentPolicies from "./ContentPolicies";
import TeamPermissions from "./TeamPermissions";
import WheelCustomization from "./WheelCustomization";
import PotsManagement from "./PotsManagement";
import WinLossManagement from "./WinLossManagement";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Users", icon: Users },
  { name: "Win / Loss", icon: Trophy },
  { name: "Wheel Customization", icon: LifeBuoy },
  { name: "Pots", icon: LifeBuoy },
  { name: "Team & Permissions", icon: ShieldCheck },
  { name: "Content & Policies", icon: FileText },
];

const activities = [
  {
    name: "Rohit Sharma",
    email: "rohit@example.com",
    action: "Joined platform",
    amount: "—",
    status: "Success",
    time: "2 mins ago",
  },
  {
    name: "Priya Singh",
    email: "priya@example.com",
    action: "Won in Wheel Game",
    amount: "+ ₹1,250",
    status: "Win",
    time: "12 mins ago",
  },
  {
    name: "Amit Kumar",
    email: "amit@example.com",
    action: "Added to Entries & Pots",
    amount: "+ ₹500",
    status: "Entry",
    time: "28 mins ago",
  },
  {
    name: "Sneha Kapoor",
    email: "sneha@example.com",
    action: "Lost in Wheel Game",
    amount: "- ₹300",
    status: "Loss",
    time: "1 hour ago",
  },
  {
    name: "Vikash Tiwari",
    email: "vikash@example.com",
    action: "Updated Profile",
    amount: "—",
    status: "Updated",
    time: "2 hours ago",
  },
];

function StatCard({
  title,
  value,
  icon: Icon,
  color,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}
        >
          <Icon size={23} />
        </div>
      </div>
      <p className="mt-5 text-sm font-medium text-slate-500">{title}</p>
      <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </h2>
    </div>
  );
}

type GraphPoint = {
  month: string;
  year?: number;
  label?: string;
  value: number;
};

function RevenueChart({ points = [] }: { points: GraphPoint[] }) {
  const chartPoints = points.slice(-6);
  const maxValue = Math.max(
    1,
    ...chartPoints.map((point) => Number(point.value) || 0),
  );
  const scaleMax = Math.ceil(maxValue / 5) * 5 || 5;

  const coordinates = chartPoints.map((point, index) => ({
    ...point,
    x:
      chartPoints.length <= 1
        ? 190
        : 15 + (index * 350) / (chartPoints.length - 1),
    y: 175 - ((Number(point.value) || 0) / scaleMax) * 150,
  }));

  const line = coordinates.map((point) => `${point.x},${point.y}`).join(" ");

  const area = coordinates.length > 0 ? `15,180 ${line} 365,180` : "";

  return (
    <div className="mt-5">
      <div className="flex">
        <div className="flex h-48 w-24 shrink-0 flex-col justify-between pb-1 pr-3 text-[10px] text-slate-400">
          {[5, 4, 3, 2, 1, 0].map((step) => (
            <span key={step}>
              ₹{Math.round((scaleMax * step) / 5).toLocaleString("en-IN")}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <svg
            viewBox="0 0 380 185"
            className="h-48 w-full"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4f46e5" stopOpacity=".2" />
                <stop offset="100%" stopColor="#4f46e5" stopOpacity="0" />
              </linearGradient>
            </defs>

            {[25, 62, 99, 136, 173].map((y) => (
              <line
                key={y}
                x1="0"
                y1={y}
                x2="380"
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="4 4"
              />
            ))}

            {coordinates.length > 0 && (
              <>
                <polygon points={area} fill="url(#revenueGradient)" />
                <polyline
                  points={line}
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
              </>
            )}

            {coordinates.map((point, index) => (
              <g key={point.label ?? `${point.month}-${index}`}>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r="4"
                  fill="white"
                  stroke="#4f46e5"
                  strokeWidth="2"
                />
                <title>
                  {`${point.label ?? point.month}: ₹${Number(
                    point.value,
                  ).toLocaleString("en-IN")}`}
                </title>
              </g>
            ))}
          </svg>

          <div className="flex justify-between gap-2 text-xs text-slate-400">
            {chartPoints.map((point, index) => (
              <span
                key={point.label ?? `${point.month}-${index}`}
                className="truncate"
              >
                {point.month}
              </span>
            ))}
          </div>
        </div>
      </div>

      {chartPoints.length === 0 && (
        <p className="mt-3 text-center text-sm text-slate-400">
          No revenue graph data available.
        </p>
      )}
    </div>
  );
}

export default function Dashboard() {
  const router = useRouter();

  const token = useAppSelector((state) => state.auth.token);
  const [activePage, setActivePage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [users, setUsers] = useState([
    { name: "Rohit Sharma", email: "rohit@example.com", status: "Active" },
    { name: "Priya Singh", email: "priya@example.com", status: "Active" },
    { name: "Amit Kumar", email: "amit@example.com", status: "Inactive" },
    { name: "Sneha Kapoor", email: "sneha@example.com", status: "Active" },
  ]);

  const filteredActivities = activities.filter((item) =>
    `${item.name} ${item.action}`.toLowerCase().includes(search.toLowerCase()),
  );

  function toggleUser(email: string) {
    setUsers((previous) =>
      previous.map((user) =>
        user.email === email
          ? {
              ...user,
              status: user.status === "Active" ? "Inactive" : "Active",
            }
          : user,
      ),
    );
  }

  const [dashboardData, setDashboardData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    const fetchDashboardOverview = async () => {
      try {
        setIsLoading(true);
        setApiError("");

        if (!token) {
          setApiError("Authentication token not found. Please log in again.");
          return;
        }

        const response = await axios.get(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/dashboard-overview`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "ngrok-skip-browser-warning": "true",
            },
          },
        );

        console.log("Dashboard API response:", response.data);

        setDashboardData(response.data?.data ?? response.data);
      } catch (error: unknown) {
        console.error("Dashboard API error:", error);

        if (axios.isAxiosError(error)) {
          setApiError(
            error.response?.data?.message ||
              error.message ||
              "Failed to load dashboard data.",
          );
        } else {
          setApiError("Something went wrong while loading the dashboard.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardOverview();
  }, [token]);

  const formatNumber = (value: number = 0) =>
    Number(value ?? 0).toLocaleString("en-IN");

  const formatCurrency = (value: number = 0) =>
    `₹${Number(value ?? 0).toLocaleString("en-IN")}`;

  // Use the new API response, with summary fallbacks.
  const totalUsers =
    dashboardData?.users?.total ?? dashboardData?.summary?.totalUsers ?? 0;

  const activeUsers = dashboardData?.users?.active ?? 0;
  const inactiveUsers = dashboardData?.users?.inactive ?? 0;
  const pendingUsers = dashboardData?.users?.pending ?? 0;

  const totalEntries =
    dashboardData?.entriesAndPots?.totalEntries ??
    dashboardData?.summary?.totalEntries ??
    0;

  const totalPots =
    dashboardData?.entriesAndPots?.totalPots ??
    dashboardData?.summary?.totalPots ??
    0;

  const totalRevenue =
    dashboardData?.revenue?.totalRevenue ??
    dashboardData?.summary?.totalRevenue ??
    0;

  const wins =
    dashboardData?.winLoss?.wins ?? dashboardData?.summary?.wins ?? 0;

  const losses =
    dashboardData?.winLoss?.losses ?? dashboardData?.summary?.losses ?? 0;

  const totalResults = wins + losses;

  const winPercent = totalResults > 0 ? (wins / totalResults) * 100 : 0;

  const lossPercent = totalResults > 0 ? (losses / totalResults) * 100 : 0;

  const revenuePoints: GraphPoint[] =
    dashboardData?.revenue?.graph?.points ??
    dashboardData?.graphs?.revenue?.points ??
    [];

  const activityItems = dashboardData?.recentActivity ?? [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Mobile menu overlay */}
      {mobileMenu && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-[10000] bg-slate-950/60 lg:hidden"
          onClick={() => setMobileMenu(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        style={{ scrollbarWidth: "none" }}
        className={`
    fixed left-0
    top-[var(--header-height,64px)]
    bottom-0 z-[10001]
    flex w-64 flex-col
    overflow-y-auto
    bg-[#080716] text-white
    transition-transform duration-300
    ${mobileMenu ? "translate-x-0" : "-translate-x-full"}
    lg:translate-x-0
  `}
      >
        <div className="flex sm:h-[20px] h-[82px] shrink-0 items-center justify-between px-5">
          <button
            type="button"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
            className="rounded-lg p-2 hover:bg-white/10 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 pb-5">
          {navigation.map(({ name, icon: Icon }) => (
            <button
              type="button"
              key={name}
              onClick={() => {
                setSearch("");
                setMobileMenu(false);

                // if (name === "Wheel Customization") {
                //   router.push("/en/wheel");
                //   return;
                // }

                setActivePage(name);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${
                activePage === name
                  ? "bg-indigo-500 font-semibold text-white shadow-lg"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={19} />
              <span>{name}</span>

              {activePage === name && (
                <ChevronRight size={16} className="ml-auto" />
              )}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main area */}
      <div className="min-h-screen lg:ml-64">
        <main className="space-y-6 p-4 sm:p-7">
          {/* Mobile navigation button */}
          <div className="flex items-center gap-3 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenu(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenu}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 shadow-sm"
            >
              <Menu size={21} />
            </button>
          </div>
          {activePage === "Dashboard" && (
            <>
              {/* KPI cards */}
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Total Users"
                  value={formatNumber(totalUsers)}
                  icon={Users}
                  color="bg-indigo-50 text-indigo-600"
                />

                <StatCard
                  title="Active Users"
                  value={formatNumber(activeUsers)}
                  icon={UserRound}
                  color="bg-emerald-50 text-emerald-600"
                />

                <StatCard
                  title="Inactive Users"
                  value={formatNumber(inactiveUsers)}
                  icon={Users}
                  color="bg-rose-50 text-rose-600"
                />

                <StatCard
                  title="Total Entries"
                  value={formatNumber(totalEntries)}
                  icon={Database}
                  color="bg-purple-50 text-purple-600"
                />

                <StatCard
                  title="Total Wheels"
                  value={formatNumber(totalPots)}
                  icon={CircleDollarSign}
                  color="bg-amber-50 text-amber-600"
                />

                <StatCard
                  title="Total Revenue"
                  value={formatCurrency(totalRevenue)}
                  icon={IndianRupee}
                  color="bg-amber-50 text-amber-600"
                />
              </section>

              {/* Charts */}
              <section className="grid grid-cols-1 gap-5 xl:grid-cols-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-bold text-slate-900">
                        Revenue Overview
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Monthly revenue performance
                      </p>
                    </div>
                    <span className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                      Revenue
                    </span>
                  </div>
                  <RevenueChart points={revenuePoints} />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-2">
                  <h2 className="font-bold text-slate-900">
                    Win / Loss Statistics
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Game result breakdown
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-7 py-7">
                    <div
                      className="relative flex h-40 w-40 items-center justify-center rounded-full"
                      style={{
                        background:
                          totalResults > 0
                            ? `conic-gradient(#4f46e5 0% ${winPercent}%, #c084fc ${winPercent}% 100%)`
                            : "#e2e8f0",
                      }}
                    >
                      <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white">
                        <strong className="text-xl">
                          {winPercent.toFixed(1)}%
                        </strong>
                        <p className="text-xs text-slate-400">
                          {formatNumber(wins)} wins
                        </p>
                        <span className="text-xs text-slate-500">
                          Total Results
                        </span>
                      </div>
                    </div>

                    <div className="space-y-5">
                      <div className="flex items-start gap-3">
                        <span className="mt-1 h-3 w-3 rounded-full bg-indigo-600" />
                        <div>
                          <p className="text-sm text-slate-500">Wins</p>

                          <strong className="text-xl">
                            {winPercent.toFixed(1)}%
                          </strong>
                          <p className="text-xs text-slate-400">
                            {formatNumber(wins)} wins
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <span className="mt-1 h-3 w-3 rounded-full bg-purple-400" />
                        <div>
                          <p className="text-sm text-slate-500">Losses</p>
                          <strong className="text-xl">
                            {lossPercent.toFixed(1)}%
                          </strong>
                          <p className="text-xs text-slate-400">
                            {formatNumber(losses)} losses
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Recent activity and user status */}
              {/* <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-5">
                <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-bold text-slate-900">
                        Recent Activity
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Latest platform activity
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setSearch("");
                      }}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      View all →
                    </button>
                  </div>
                  <div className="relative my-4">
                    <Search
                      size={16}
                      className="absolute left-3 top-3 text-slate-400"
                    />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search activity..."
                      className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-400"
                    />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-xs">
                      <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                        <tr>
                          {[
                            "User",
                            "Wheel Name",
                            "Activity",
                            "Amount",
                            "Status",
                            "Time",
                          ].map((item) => (
                            <th key={item} className="px-3 py-3">
                              {item}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredActivities.map((item) => (
                          <tr
                            key={item.email}
                            className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                          >
                            <td className="px-3 py-4">
                              <strong className="block whitespace-nowrap text-slate-800">
                                {item.name}
                              </strong>
                              <span className="mt-1 block text-slate-400">
                                {item.email}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-3 py-4">
                              {item.name}
                            </td>
                            <td className="whitespace-nowrap px-3 py-4">
                              {item.action}
                            </td>
                            <td className="whitespace-nowrap px-3 py-4 font-semibold">
                              {item.amount}
                            </td>
                            <td className="px-3 py-4">
                              <span
                                className={`rounded-full px-2.5 py-1 font-medium ${item.status === "Win" || item.status === "Success" ? "bg-emerald-50 text-emerald-700" : item.status === "Loss" ? "bg-rose-50 text-rose-700" : "bg-indigo-50 text-indigo-700"}`}
                              >
                                {item.status}
                              </span>
                            </td>
                            <td className="whitespace-nowrap px-3 py-4 text-slate-400">
                              {item.time}
                            </td>
                          </tr>
                        ))}
                        {filteredActivities.length === 0 && (
                          <tr>
                            <td
                              colSpan={5}
                              className="px-3 py-8 text-center text-slate-500"
                            >
                              No activity found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-5 xl:col-span-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <h2 className="font-bold text-slate-900">User Status</h2>

                    <ProgressRow
                      label="Active Users"
                      count={`${formatNumber(activeUsers)} / ${formatNumber(totalUsers)}`}
                      percent={
                        totalUsers > 0
                          ? Math.min(100, (activeUsers / totalUsers) * 100)
                          : 0
                      }
                      color="bg-emerald-500"
                    />

                    <ProgressRow
                      label="Inactive Users"
                      count={`${formatNumber(inactiveUsers)} / ${formatNumber(totalUsers)}`}
                      percent={
                        totalUsers > 0
                          ? Math.min(100, (inactiveUsers / totalUsers) * 100)
                          : 0
                      }
                      color="bg-purple-500"
                    />

                    <ProgressRow
                      label="Pending Users"
                      count={`${formatNumber(pendingUsers)} / ${formatNumber(totalUsers)}`}
                      percent={
                        totalUsers > 0
                          ? Math.min(100, (pendingUsers / totalUsers) * 100)
                          : 0
                      }
                      color="bg-amber-500"
                    />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <h2 className="mb-4 font-bold text-slate-900">
                      Quick Actions
                    </h2>
                    {[
                      { label: "Manage Users", page: "Users", icon: Users },
                      {
                        label: "Customize Wheel",
                        page: "Wheel Customization",
                        icon: Settings,
                      },
                      {
                        label: "Team & Permissions",
                        page: "Team & Permissions",
                        icon: ShieldCheck,
                      },
                      {
                        label: "Edit Policies",
                        page: "Content & Policies",
                        icon: FileText,
                      },
                    ].map(({ label, page, icon: Icon }) => (
                      <button
                        key={page}
                        onClick={() => {
                          // if (page === "Wheel Customization") {
                          //   router.push("/en/wheel");
                          //   return;
                          // }

                          setActivePage(page);
                        }}
                        className="mb-2 flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 text-left text-sm transition hover:border-indigo-200 hover:bg-indigo-50"
                      >
                        <span className="flex items-center gap-3">
                          <Icon size={18} className="text-indigo-600" />
                          {label}
                        </span>
                        <ChevronRight size={17} className="text-slate-400" />
                      </button>
                    ))}
                  </div>
                </div>
              </section> */}
            </>
          )}

          {activePage === "Users" && <UserManagement />}

          {activePage !== "Dashboard" && activePage !== "Users" && (
            <section>
              {activePage === "Team & Permissions" && <TeamPermissions />}

              {activePage === "Win / Loss" && <WinLossManagement />}
              {activePage === "Wheel Customization" && <WheelCustomization />}

              {activePage === "Pots" && <PotsManagement />}
              {activePage === "Content & Policies" && <ContentPolicies />}
            </section>
          )}
        </main>
      </div>

      {mobileMenu && (
        <button
          className="fixed inset-0 z-20 bg-slate-950/40 lg:hidden"
          onClick={() => setMobileMenu(false)}
          aria-label="Close navigation"
        />
      )}
    </div>
  );
}

function ProgressRow({
  label,
  count,
  percent,
  color,
}: {
  label: string;
  count: string;
  percent: number;
  color: string;
}) {
  return (
    <div className="mt-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-xs text-slate-500">{count}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      <p className="mt-1 text-right text-xs text-slate-400">
        {percent.toFixed(1)}%
      </p>{" "}
    </div>
  );
}

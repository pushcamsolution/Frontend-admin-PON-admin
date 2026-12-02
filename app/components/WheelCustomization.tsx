"use client";

import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import Link from "next/link";
import { useLocale } from "next-intl";
import {
  FaCalendarAlt,
  FaUsers,
  FaGlobe,
  FaLock,
  FaRedo,
} from "react-icons/fa";
import { useAppSelector } from "../store/hooks";
import { useRouter } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

interface WheelEvent {
  id: string;
  title: string;
  description?: string;
  scheduledDateTime: string;
  maxParticipants?: number;
  currentParticipants: number;
  isPublic: boolean;
  status: string;
}

interface ApiError {
  message?: string;
}

interface ApiResponse {
  success: boolean;
  message?: string;
  data?: {
    items?: Record<string, any>[];
    count?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
  };
}

function formatDate(date?: string) {
  if (!date) return "Date not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date not available";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusColor(status: string) {
  switch (status?.toLowerCase()) {
    case "live":
    case "active":
      return "bg-green-100 text-green-700";

    case "upcoming":
      return "bg-amber-100 text-amber-700";

    default:
      return "bg-gray-100 text-gray-700";
  }
}

export default function WheelCustomization() {
  const locale = useLocale();
  const router = useRouter();
  const token = useAppSelector((state) => state.auth.token);

  const [events, setEvents] = useState<WheelEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchEvents = useCallback(async () => {
    if (!API_URL) {
      setError("API URL is not configured.");
      setIsLoading(false);
      return;
    }

    if (!token) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await axios.get<ApiResponse>(`${API_URL}/live-rooms`, {
        params: {
          page: 1,
          limit: 100,
          filter: "all",
        },
        headers: {
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true",
        },
      });

      const items = response.data?.data?.items ?? [];

      const formattedEvents: WheelEvent[] = items.map((item) => ({
        id: item._id || item.id,
        title: item.title || "Untitled Wheel",
        description: item.description || "",
        scheduledDateTime: item.scheduledAt || item.scheduledDateTime || "",
        maxParticipants: item.maxParticipants,
        currentParticipants:
          item.participantCount ?? item.currentParticipants ?? 0,
        isPublic: item.isPublic ?? true,
        status: (item.status || "upcoming").toLowerCase(),
      }));

      setEvents(formattedEvents);
    } catch (err) {
      const apiError = err as {
        response?: { data?: ApiError };
        message?: string;
      };

      console.error("Failed to fetch live rooms:", err);

      setError(
        apiError.response?.data?.message ||
          apiError.message ||
          "Failed to load wheels. Please try again.",
      );

      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const now = Date.now();

  const activeWheels = events.filter(
    (event) => event.status === "live" || event.status === "active",
  );

  const upcomingWheels = events.filter((event) => {
    const scheduledTime = new Date(event.scheduledDateTime).getTime();

    return (
      event.status !== "live" &&
      event.status !== "active" &&
      Number.isFinite(scheduledTime) &&
      scheduledTime > now
    );
  });

  const pastWheels = events.filter((event) => {
    const scheduledTime = new Date(event.scheduledDateTime).getTime();

    return (
      event.status !== "live" &&
      event.status !== "active" &&
      Number.isFinite(scheduledTime) &&
      scheduledTime <= now
    );
  });

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Wheel Management</h1>
          <p className="mt-1 text-sm text-gray-500">
            View active wheels and upcoming wheel events.
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.push("/wheel")}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
        >
          Create Pot
        </button>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={fetchEvents}
            className="shrink-0 text-sm font-semibold text-red-700 hover:underline"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Active Wheels */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-gray-900">Active Wheels</h2>

          <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700">
            {activeWheels.length}
          </span>
        </div>

        {isLoading ? (
          <LoadingState />
        ) : activeWheels.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {activeWheels.map((event) => (
              <WheelCard key={event.id} event={event} locale={locale} />
            ))}
          </div>
        ) : (
          <EmptyState
            message="No active wheels found."
            description="There are currently no active wheels to display."
          />
        )}
      </section>

      {/* Upcoming Wheels */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-gray-900">
            Upcoming Wheels
          </h2>

          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
            {upcomingWheels.length}
          </span>
        </div>

        {isLoading ? (
          <LoadingState />
        ) : upcomingWheels.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {upcomingWheels.map((event) => (
              <WheelCard key={event.id} event={event} locale={locale} />
            ))}
          </div>
        ) : (
          <EmptyState
            message="No upcoming wheels found."
            description="There are no upcoming wheels scheduled at the moment."
          />
        )}
      </section>

      {/* Past Wheels */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold text-gray-900">Past Wheels</h2>

          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700">
            {pastWheels.length}
          </span>
        </div>

        {isLoading ? (
          <LoadingState />
        ) : pastWheels.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {pastWheels.map((event) => (
              <WheelCard key={event.id} event={event} locale={locale} />
            ))}
          </div>
        ) : (
          <EmptyState
            message="No past wheels found."
            description="Previously scheduled wheels will appear here."
          />
        )}
      </section>
    </div>
  );
}

function WheelCard({ event, locale }: { event: WheelEvent; locale: string }) {
  const isActive = event.status === "live" || event.status === "active";

  const scheduledTime = new Date(event.scheduledDateTime).getTime();

  const displayStatus = isActive
    ? "live"
    : Number.isFinite(scheduledTime) && scheduledTime <= Date.now()
      ? "past"
      : "upcoming";

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-lg transition-shadow duration-200 hover:shadow-xl">
      {/* Status */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(
            displayStatus,
          )}`}
        >
          {displayStatus.toUpperCase()}
        </span>

        {isActive && (
          <span className="flex items-center gap-2 text-xs font-semibold text-green-700">
            <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
            Live Now
          </span>
        )}
      </div>

      {/* Title */}
      <h3 className="mb-2 line-clamp-2 text-xl font-semibold text-gray-800">
        {event.title}
      </h3>

      {/* Description */}
      {event.description && (
        <p className="mb-4 line-clamp-2 text-sm text-gray-600">
          {event.description}
        </p>
      )}

      {/* Event Details */}
      <div className="mb-4 space-y-3">
        <div className="flex items-start gap-2 text-sm text-gray-600">
          <FaCalendarAlt className="mt-0.5 shrink-0 text-primary" />
          <span>{formatDate(event.scheduledDateTime)}</span>
        </div>

        {event.maxParticipants != null && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <FaUsers className="shrink-0 text-primary" />
            <span>
              {event.currentParticipants} / {event.maxParticipants} Participants
            </span>
          </div>
        )}

        <div className="flex items-center gap-2 text-sm text-gray-600">
          {event.isPublic ? (
            <FaGlobe className="shrink-0 text-primary" />
          ) : (
            <FaLock className="shrink-0 text-primary" />
          )}

          <span>{event.isPublic ? "Public" : "Private"}</span>
        </div>
      </div>

      {/* View Event */}
      <Link
        href={`/${locale}/live-event/${event.id}`}
        className={`block w-full rounded-lg px-4 py-2.5 text-center font-semibold text-white transition-colors ${
          isActive
            ? "bg-green-600 hover:bg-green-700"
            : "bg-primary hover:bg-primary/90"
        }`}
      >
        View Event
      </Link>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-gray-100 bg-white p-6"
        >
          <div className="mb-5 h-6 w-20 rounded-full bg-gray-200" />
          <div className="mb-3 h-6 w-3/4 rounded bg-gray-200" />
          <div className="mb-2 h-4 w-full rounded bg-gray-100" />
          <div className="mb-6 h-4 w-2/3 rounded bg-gray-100" />

          <div className="space-y-3">
            <div className="h-4 w-4/5 rounded bg-gray-100" />
            <div className="h-4 w-3/5 rounded bg-gray-100" />
            <div className="h-4 w-2/5 rounded bg-gray-100" />
          </div>

          <div className="mt-5 h-10 rounded-lg bg-gray-200" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({
  message,
  description,
}: {
  message: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-gray-300 bg-white px-4 py-10 text-center">
      <p className="font-semibold text-gray-700">{message}</p>

      <p className="mt-1 text-sm text-gray-500">{description}</p>
    </div>
  );
}

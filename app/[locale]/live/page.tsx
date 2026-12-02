"use client";

import { motion } from "framer-motion";
import { useRouter, useParams } from "next/navigation";
import React, { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { toast } from "react-toastify";
import Dialog from "../../components/Dialog";
import { FaCalendarAlt, FaUsers, FaGlobe, FaLock, FaPlus, FaEdit, FaTrash } from "react-icons/fa";
import { useAppSelector } from "../../store/hooks";
import Link from "next/link";
import { apiService, ApiError } from "../../lib/apiService";
import { useEditAllSetting } from "@/app/context/EditAllSettingContext";
import { initialWheelData } from "@/app/common/data";

interface LiveEvent {
    id: string;
    title: string;
    description?: string;
    scheduledDateTime: string;
    maxParticipants?: number;
    isPublic: boolean;
    status: string;
    createdAt: string;
    createdBy?: {
        id: string;
        name: string;
        email: string;
    };
    hostId?: {
        id: string;
        fullName?: string;
        name?: string;
        email: string;
        userType?: string;
        imageUrl?: string | null;
    };
    currentParticipants?: number;
    eventUrl?: string;
}

export default function LiveEventsPage() {
    const router = useRouter();
    const params = useParams();
    const locale = params?.locale as string || 'en';
    const t = useTranslations();
    // const {
    //     duringSpinSettings,
    //     afterSpinSettings,
    //     appearanceSettings,
    //     entriesSettings,
    // } = useEditAllSetting();
    // console.log({ duringSpinSettings: duringSpinSettings, afterSpinSettings: afterSpinSettings, appearanceSettings: appearanceSettings, entriesSettings: entriesSettings })
    // Get data from Redux
    const token = useAppSelector((state) => state.auth.token);
    const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
    const user = useAppSelector((state) => state.auth.loginResponse);
    const [events, setEvents] = useState<LiveEvent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeTab, setActiveTab] = useState<"upcoming" | "past">("upcoming");
    const [currentPage, setCurrentPage] = useState(1);
    const [limit] = useState(10);
    const [pagination, setPagination] = useState({
        totalPages: 1,
        totalCount: 0,
        page: 1,
        limit: 10,
    });
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [editingEventId, setEditingEventId] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        scheduledDateTime: "",
        maxParticipants: "",
    });
    const [editFormData, setEditFormData] = useState({
        title: "",
        description: "",
        scheduledDateTime: "",
        maxParticipants: "",
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const abortControllerRef = useRef<AbortController | null>(null);

    // Set auth token when token changes
    useEffect(() => {
        if (token) {
            apiService.setAuthToken(token);
        } else {
            apiService.clearAuthToken();
        }
    }, [token]);

    useEffect(() => {
        if (token) {
            fetchEvents();
        }

        // Cleanup: abort any pending requests when component unmounts or dependencies change
        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
        };
    }, [token, activeTab, currentPage]);

    // Reset to page 1 when tab changes
    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab]);

    const fetchEvents = async () => {
        // Cancel any previous request
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }

        // Create new AbortController for this request
        const abortController = new AbortController();
        abortControllerRef.current = abortController;

        setIsLoading(true);
        setError("");

        try {
            const response = await apiService.get("/live-rooms", {
                params: {
                    filter: activeTab,
                    page: currentPage,
                    limit: limit,
                },
                signal: abortController.signal,
            });

            if (response?.success && response?.data?.items) {
                // Map API response to LiveEvent interface
                const eventsArray: LiveEvent[] = response.data.items.map((item: any) => {
                    const host = item.hostId || item.host;
                    return {
                        id: item._id || item.id,
                        title: item.title || '',
                        description: item.description,
                        scheduledDateTime: item.scheduledAt || item.scheduledDateTime,
                        maxParticipants: item.maxParticipants,
                        isPublic: item.isPublic ?? true, // Default to true if not provided
                        status: item.status || 'upcoming',
                        createdAt: item.createdAt || '',
                        createdBy: host ? {
                            id: host._id || host.id,
                            name: host.fullName || host.name || '',
                            email: host.email || '',
                        } : undefined,
                        hostId: host ? {
                            id: host._id || host.id,
                            fullName: host.fullName,
                            name: host.fullName || host.name,
                            email: host.email || '',
                            userType: host.userType,
                            imageUrl: host.imageUrl,
                        } : undefined,
                        currentParticipants: item.participantCount || item.currentParticipants || 0,
                        eventUrl: item.eventUrl,
                    };
                });
                setEvents(eventsArray);

                // Update pagination metadata
                if (response.data) {
                    setPagination({
                        totalPages: response.data.totalPages || 1,
                        totalCount: response.data.count || 0,
                        page: response.data.page || currentPage,
                        limit: response.data.limit || limit,
                    });
                }
            } else {
                setEvents([]);
            }
        } catch (error) {
            // Don't set error state if request was aborted
            if (abortController.signal.aborted) {
                return;
            }

            console.error("Fetch events error:", error);
            const apiError = error as ApiError;
            setError(
                apiError.message ||
                "Failed to load live events. Please try again."
            );
            setEvents([]);
        } finally {
            // Only update loading state if request wasn't aborted
            if (!abortController.signal.aborted) {
                setIsLoading(false);
            }
        }
    };

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        const { name, value, type } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]:
                type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
        }));
        setSubmitError("");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.title.trim()) {
            setSubmitError(t("pleaseEnterRoomTitle"));
            return;
        }

        if (!formData.scheduledDateTime) {
            setSubmitError(t("pleaseSelectDateTime"));
            return;
        }

        setIsSubmitting(true);
        setSubmitError("");

        try {
            if (!token) {
                router.push(`/${locale}/auth?mode=login`);
                return;
            }

            const scheduledAt = new Date(formData.scheduledDateTime).toISOString();

            const response = await apiService.post<{ id: string }>("/live-rooms", {
                title: formData.title.trim(),
                description: formData.description.trim(),
                scheduledAt,
                maxParticipants: formData.maxParticipants
                    ? parseInt(formData.maxParticipants)
                    : undefined,
                wheelSettings: initialWheelData
            });

            if (response?.success || response?.data) {
                toast.success(t("liveRoomCreatedSuccessfully"));
                const eventId = response.data?.id || response.id;
                setIsCreateDialogOpen(false);
                setFormData({
                    title: "",
                    description: "",
                    scheduledDateTime: "",
                    maxParticipants: "",
                });
                // Refresh events list
                fetchEvents();
                // Navigate to the event page
                if (eventId) {
                    router.push(`/${locale}/live-event/${eventId}`);
                }
            } else {
                throw new Error(t("failedToCreateRoom"));
            }
        } catch (error) {
            console.error("Create room error:", error);
            const apiError = error as ApiError;
            const errorMessage = apiError.message || t("failedToCreateLiveRoom");
            setSubmitError(errorMessage);
            toast.error(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCloseDialog = () => {
        setIsCreateDialogOpen(false);
        setFormData({
            title: "",
            description: "",
            scheduledDateTime: "",
            maxParticipants: "",
        });
        setSubmitError("");
    };

    const handleCloseEditDialog = () => {
        setIsEditDialogOpen(false);
        setEditingEventId(null);
        setEditFormData({
            title: "",
            description: "",
            scheduledDateTime: "",
            maxParticipants: "",
        });
        setSubmitError("");
    };

    const handleEdit = (event: LiveEvent) => {
        setEditingEventId(event.id);
        setEditFormData({
            title: event.title || "",
            description: event.description || "",
            scheduledDateTime: event.scheduledDateTime ? new Date(event.scheduledDateTime).toISOString().slice(0, 16) : "",
            maxParticipants: event.maxParticipants?.toString() || "",
        });
        setIsEditDialogOpen(true);
    };

    const handleEditChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        const { name, value, type } = e.target;
        setEditFormData((prev) => ({
            ...prev,
            [name]:
                type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
        }));
        setSubmitError("");
    };

    const handleEditSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!editFormData.title.trim()) {
            setSubmitError(t("pleaseEnterRoomTitle"));
            return;
        }

        if (!editFormData.scheduledDateTime) {
            setSubmitError(t("pleaseSelectDateTime"));
            return;
        }

        if (!editingEventId) {
            setSubmitError(t("eventIdMissing"));
            return;
        }

        setIsEditing(true);
        setSubmitError("");

        try {
            if (!token) {
                router.push(`/${locale}/auth?mode=login`);
                return;
            }

            const scheduledAt = new Date(editFormData.scheduledDateTime).toISOString();

            const response = await apiService.put(`/live-rooms/${editingEventId}`, {
                title: editFormData.title.trim(),
                description: editFormData.description.trim(),
                scheduledAt,
                maxParticipants: editFormData.maxParticipants
                    ? parseInt(editFormData.maxParticipants)
                    : undefined,
            });

            if (response?.success || response?.data) {
                toast.success(t("liveRoomUpdatedSuccessfully"));
                handleCloseEditDialog();
                // Refresh events list
                fetchEvents();
            } else {
                throw new Error(t("failedToUpdateRoom"));
            }
        } catch (error) {
            console.error("Update room error:", error);
            const apiError = error as ApiError;
            const errorMessage = apiError.message || t("failedToUpdateLiveRoom");
            setSubmitError(errorMessage);
            toast.error(errorMessage);
        } finally {
            setIsEditing(false);
        }
    };

    const handleDelete = async (eventId: string) => {
        if (!confirm(t("confirmDeleteLiveRoom"))) {
            return;
        }

        setIsDeleting(eventId);
        try {
            await apiService.delete(`/live-rooms/${eventId}`);
            toast.success(t("liveRoomDeletedSuccessfully"));
            // Refresh events list
            fetchEvents();
        } catch (error) {
            console.error("Delete room error:", error);
            const apiError = error as ApiError;
            toast.error(apiError.message || t("failedToDeleteLiveRoom"));
        } finally {
            setIsDeleting(null);
        }
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case "upcoming":
                return "bg-blue-100 text-blue-800";
            case "live":
                return "bg-green-100 text-green-800";
            case "ended":
                return "bg-gray-100 text-gray-800";
            default:
                return "bg-gray-100 text-gray-800";
        }
    };

    // Redirect if not logged in
    React.useEffect(() => {
        if (!isAuthenticated || !token) {
            router.push(`/${locale}/auth?mode=login`);
        }
    }, [isAuthenticated, token, router, locale]);

    // Show loading state while checking authentication
    if (!isAuthenticated || !token) {
        return (
            <div className="relative w-full min-h-screen overflow-hidden py-12 px-4 sm:px-6 lg:px-8">
                <div className="background-blur-left" />
                <div className="background-blur-right" />
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                        <p className="text-white">{t("loading")}</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="relative w-full min-h-screen overflow-hidden py-12 px-4 sm:px-6 lg:px-8">
                <div className="background-blur-left" />
                <div className="background-blur-right" />

                <div className="relative max-w-6xl mx-auto z-10">
                    {/* Header with Create Button */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                        <h1 className="text-3xl sm:text-4xl font-bold text-white">
                            {t("liveEvents")}
                        </h1>
                        <button
                            onClick={() => setIsCreateDialogOpen(true)}
                            className="flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-white font-semibold hover:bg-primary/90 transition-colors duration-200 shadow-lg"
                        >
                            <FaPlus />
                            <span>{t("createLiveEvent")}</span>
                        </button>
                    </div>

                    {/* Tabs */}
                    <div className="bg-org-light rounded-2xl p-1 mb-6 flex gap-2">
                        <button
                            onClick={() => setActiveTab("upcoming")}
                            className={`flex-1 px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${activeTab === "upcoming"
                                ? "bg-primary text-white shadow-md"
                                : "text-gray-600 hover:text-gray-800"
                                }`}
                        >
                            {t("upcoming")}
                        </button>
                        <button
                            onClick={() => setActiveTab("past")}
                            className={`flex-1 px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${activeTab === "past"
                                ? "bg-primary text-white shadow-md"
                                : "text-gray-600 hover:text-gray-800"
                                }`}
                        >
                            {t("past")}
                        </button>
                    </div>

                    {/* Events List */}
                    {isLoading ? (
                        <div className="flex items-center justify-center min-h-[40vh]">
                            <div className="text-center">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                                <p className="text-white">{t("loadingEvents")}</p>
                            </div>
                        </div>
                    ) : error ? (
                        <div className="bg-org-light rounded-2xl p-8 text-center">
                            <p className="text-red-600 mb-4">{error}</p>
                            <button
                                onClick={fetchEvents}
                                className="px-6 py-3 rounded-full bg-primary text-white font-semibold hover:bg-primary/90 transition-colors duration-200"
                            >
                                {t("retry")}
                            </button>
                        </div>
                    ) : events.length === 0 ? (
                        <div className="bg-org-light rounded-2xl p-12 text-center">
                            <p className="text-gray-600 text-lg mb-4">
                                {activeTab === "upcoming" ? t("noUpcomingEventsFound") : t("noPastEventsFound")}
                            </p>
                            {activeTab === "upcoming" && (
                                <button
                                    onClick={() => setIsCreateDialogOpen(true)}
                                    className="px-6 py-3 rounded-full bg-primary text-white font-semibold hover:bg-primary/90 transition-colors duration-200"
                                >
                                    {t("createYourFirstEvent")}
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {events.map((event) => (
                                <motion.div
                                    key={event.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.3 }}
                                    className="bg-org-light rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow duration-200"
                                >
                                    <div className="flex items-start justify-between mb-4">
                                        <span
                                            className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                                                event.status
                                            )}`}
                                        >
                                            {event.status?.toUpperCase() || "UPCOMING"}
                                        </span>
                                        {activeTab === "upcoming" && (
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => handleEdit(event)}
                                                    className="p-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition-colors duration-200"
                                                    aria-label={t("editEvent")}
                                                    title={t("editEvent")}
                                                >
                                                    <FaEdit size={14} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(event.id)}
                                                    disabled={isDeleting === event.id}
                                                    className="p-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                                    aria-label={t("deleteEvent")}
                                                    title={t("deleteEvent")}
                                                >
                                                    <FaTrash size={14} />
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    <h3 className="text-xl font-semibold mb-2 text-gray-800 line-clamp-2">
                                        {event.title}
                                    </h3>

                                    {event.description && (
                                        <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                                            {event.description}
                                        </p>
                                    )}

                                    <div className="space-y-2 mb-4">
                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            <FaCalendarAlt className="text-primary" />
                                            <span>{formatDate(event.scheduledDateTime)}</span>
                                        </div>

                                        {event.maxParticipants && (
                                            <div className="flex items-center gap-2 text-sm text-gray-600">
                                                <FaUsers className="text-primary" />
                                                <span>
                                                    {event.currentParticipants || 0} / {event.maxParticipants} {t("participants")}
                                                </span>
                                            </div>
                                        )}

                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            {event.isPublic ? (
                                                <FaGlobe className="text-primary" />
                                            ) : (
                                                <FaLock className="text-primary" />
                                            )}
                                            <span>{event.isPublic ? t("public") : t("private")}</span>
                                        </div>
                                    </div>

                                    <Link
                                        href={`/${locale}/live-event/${event.id}`}
                                        className="block w-full text-center px-4 py-2 rounded-lg bg-primary text-white font-semibold hover:bg-primary/90 transition-colors duration-200"
                                    >
                                        {t("viewEvent")}
                                    </Link>
                                </motion.div>
                            ))}
                        </div>
                    )}

                    {/* Pagination Controls */}
                    {events.length > 0 && pagination.totalPages > 1 && (
                        <div className="mt-8 flex items-center justify-center gap-4">
                            <button
                                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                                disabled={currentPage === 1 || isLoading}
                                className="px-4 py-2 rounded-lg bg-org-light text-gray-700 font-semibold hover:bg-primary hover:text-white transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {t("previous")}
                            </button>

                            <div className="flex items-center gap-2">
                                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pageNum) => {
                                    // Show first page, last page, current page, and pages around current
                                    if (
                                        pageNum === 1 ||
                                        pageNum === pagination.totalPages ||
                                        (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                                    ) {
                                        return (
                                            <button
                                                key={pageNum}
                                                onClick={() => setCurrentPage(pageNum)}
                                                disabled={isLoading}
                                                className={`px-4 py-2 rounded-lg font-semibold transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${currentPage === pageNum
                                                    ? "bg-primary text-white"
                                                    : "bg-org-light text-gray-700 hover:bg-primary hover:text-white"
                                                    }`}
                                            >
                                                {pageNum}
                                            </button>
                                        );
                                    } else if (
                                        pageNum === currentPage - 2 ||
                                        pageNum === currentPage + 2
                                    ) {
                                        return (
                                            <span key={pageNum} className="px-2 text-gray-500">
                                                ...
                                            </span>
                                        );
                                    }
                                    return null;
                                })}
                            </div>

                            <button
                                onClick={() => setCurrentPage((prev) => Math.min(pagination.totalPages, prev + 1))}
                                disabled={currentPage === pagination.totalPages || isLoading}
                                className="px-4 py-2 rounded-lg bg-org-light text-gray-700 font-semibold hover:bg-primary hover:text-white transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {t("next")}
                            </button>

                            <div className="text-sm text-gray-600 ml-4">
                                {t("page")} {pagination.page} {t("of")} {pagination.totalPages} ({pagination.totalCount} {t("total")})
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Edit Event Dialog */}
            <Dialog
                open={isEditDialogOpen}
                onClose={handleCloseEditDialog}
                width="max-w-4xl"
                padding="p-6 sm:p-8"
                backgroundClassName="bg-org-light"
            >
                <div>
                    <h2 className="text-2xl sm:text-3xl font-semibold text-center mb-6 text-gray-800">
                        {t("editLiveRoom")}
                    </h2>

                    {submitError && (
                        <div className="bg-red-100/80 border border-red-400/50 text-red-700 px-4 py-3 rounded mb-4 text-sm">
                            {submitError}
                        </div>
                    )}

                    <form className="space-y-5" onSubmit={handleEditSubmit}>
                        {/* Room title */}
                        <div>
                            <label
                                htmlFor="edit-title"
                                className="block text-sm font-medium text-gray-700 mb-2"
                            >
                                {t("roomTitle")}
                            </label>
                            <input
                                id="edit-title"
                                name="title"
                                type="text"
                                required
                                value={editFormData.title}
                                onChange={handleEditChange}
                                className="appearance-none block w-full px-4 py-3 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                                placeholder={t("enterRoomTitle")}
                            />
                        </div>

                        {/* Description */}
                        <div>
                            <label
                                htmlFor="edit-description"
                                className="block text-sm font-medium text-gray-700 mb-2"
                            >
                                {t("descriptionOptional")}
                            </label>
                            <textarea
                                id="edit-description"
                                name="description"
                                rows={3}
                                value={editFormData.description}
                                onChange={handleEditChange}
                                className="appearance-none block w-full px-4 py-3 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary bg-white resize-none"
                                placeholder={t("enterDescriptionOptional")}
                            />
                        </div>

                        {/* Date & time */}
                        <div>
                            <label
                                htmlFor="edit-scheduledDateTime"
                                className="block text-sm font-medium text-gray-700 mb-2"
                            >
                                Date & time
                            </label>
                            <div className="relative">
                                <input
                                    id="edit-scheduledDateTime"
                                    name="scheduledDateTime"
                                    type="datetime-local"
                                    required
                                    value={editFormData.scheduledDateTime}
                                    onChange={handleEditChange}
                                    min={new Date().toISOString().slice(0, 16)}
                                    className="appearance-none block w-full px-4 py-3 pr-12 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                                />
                                <FaCalendarAlt className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                        </div>

                        {/* Max participants */}
                        <div>
                            <label
                                htmlFor="edit-maxParticipants"
                                className="block text-sm font-medium text-gray-700 mb-2"
                            >
                                {t("maxParticipantsOptional")}
                            </label>
                            <input
                                id="edit-maxParticipants"
                                name="maxParticipants"
                                type="number"
                                min="1"
                                value={editFormData.maxParticipants}
                                onChange={handleEditChange}
                                className="appearance-none block w-full px-4 py-3 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                                placeholder={t("leaveEmptyForUnlimited")}
                            />
                        </div>

                        {/* Update button */}
                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={isEditing}
                                className="w-full px-6 py-3 rounded-lg bg-primary text-white font-semibold hover:bg-primary/90 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isEditing ? t("updating") : t("update")}
                            </button>
                        </div>
                    </form>
                </div>
            </Dialog>

            {/* Create Event Dialog */}
            <Dialog
                open={isCreateDialogOpen}
                onClose={handleCloseDialog}
                width="max-w-4xl"
                padding="p-6 sm:p-8"
                backgroundClassName="bg-org-light"
            >
                <div>
                    <h2 className="text-2xl sm:text-3xl font-semibold text-center mb-6 text-gray-800">
                        {t("createLiveRoom")}
                    </h2>

                    {submitError && (
                        <div className="bg-red-100/80 border border-red-400/50 text-red-700 px-4 py-3 rounded mb-4 text-sm">
                            {submitError}
                        </div>
                    )}

                    <form className="space-y-5" onSubmit={handleSubmit}>
                        {/* Room title */}
                        <div>
                            <label
                                htmlFor="title"
                                className="block text-sm font-medium text-gray-700 mb-2"
                            >
                                {t("roomTitle")}
                            </label>
                            <input
                                id="title"
                                name="title"
                                type="text"
                                required
                                value={formData.title}
                                onChange={handleChange}
                                className="appearance-none block w-full px-4 py-3 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                                placeholder={t("enterRoomTitle")}
                            />
                        </div>

                        {/* Description */}
                        <div>
                            <label
                                htmlFor="description"
                                className="block text-sm font-medium text-gray-700 mb-2"
                            >
                                {t("descriptionOptional")}
                            </label>
                            <textarea
                                id="description"
                                name="description"
                                rows={3}
                                value={formData.description}
                                onChange={handleChange}
                                className="appearance-none block w-full px-4 py-3 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary bg-white resize-none"
                                placeholder={t("enterDescriptionOptional")}
                            />
                        </div>

                        {/* Date & time */}
                        <div>
                            <label
                                htmlFor="scheduledDateTime"
                                className="block text-sm font-medium text-gray-700 mb-2"
                            >
                                {t("dateTime")}
                            </label>
                            <div className="relative">
                                <input
                                    id="scheduledDateTime"
                                    name="scheduledDateTime"
                                    type="datetime-local"
                                    required
                                    value={formData.scheduledDateTime}
                                    onChange={handleChange}
                                    min={new Date().toISOString().slice(0, 16)}
                                    className="appearance-none block w-full px-4 py-3 pr-12 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                                />
                                <FaCalendarAlt className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                        </div>

                        {/* Max participants */}
                        <div>
                            <label
                                htmlFor="maxParticipants"
                                className="block text-sm font-medium text-gray-700 mb-2"
                            >
                                {t("maxParticipantsOptional")}
                            </label>
                            <input
                                id="maxParticipants"
                                name="maxParticipants"
                                type="number"
                                min="1"
                                value={formData.maxParticipants}
                                onChange={handleChange}
                                className="appearance-none block w-full px-4 py-3 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                                placeholder={t("leaveEmptyForUnlimited")}
                            />
                        </div>

                        {/* Create button */}
                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full px-6 py-3 rounded-lg bg-primary text-white font-semibold hover:bg-primary/90 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? t("creating") : t("create")}
                            </button>
                        </div>
                    </form>
                </div>
            </Dialog>
        </>
    );
}


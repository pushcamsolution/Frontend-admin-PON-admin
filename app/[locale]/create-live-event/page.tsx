"use client";

import axios from "axios";
import { motion } from "framer-motion";
import { useRouter, useParams } from "next/navigation";
import React, { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useTranslations } from "next-intl";
import { toast } from "react-toastify";
import Dialog from "../../components/Dialog";
import { FaCalendarAlt } from "react-icons/fa";
import { useAppSelector } from "../../store/hooks";

export default function CreateLiveEventPage() {
    const router = useRouter();
    const params = useParams();
    const locale = params?.locale as string || 'en';
    const { user } = useAuth() || {};
    const t = useTranslations();
    const token = useAppSelector((state) => state.auth.token);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [isOpen, setIsOpen] = useState(true);

    const [formData, setFormData] = useState({
        title: "",
        description: "",
        scheduledDateTime: "",
        maxParticipants: "",
    });

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        const { name, value, type } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]:
                type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
        }));
        setError("");
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.title.trim()) {
            setError("Please enter a room title");
            return;
        }

        if (!formData.scheduledDateTime) {
            setError("Please select date & time");
            return;
        }

        setIsLoading(true);
        setError("");

        try {
            if (!token) {
                router.push(`/${locale}/auth?mode=login`);
                return;
            }

            const api = axios.create({
                baseURL: process.env.NEXT_PUBLIC_API_BASE_URL + "/api",
            });

            api.defaults.headers.common["Authorization"] = `Bearer ${token}`;

            const scheduledDateTime = new Date(formData.scheduledDateTime).toISOString();

            const response = await api.post("/live-events", {
                title: formData.title.trim(),
                description: formData.description.trim(),
                scheduledDateTime,
                maxParticipants: formData.maxParticipants
                    ? parseInt(formData.maxParticipants)
                    : null,
                isPublic: true,
            });

            if (response.data?.success || response.data?.data) {
                toast.success("Live room created successfully!");
                const eventId = response.data?.data?.id || response.data?.id;
                setIsOpen(false);
                router.push(`/live-event/${eventId}`);
            } else {
                throw new Error("Failed to create room");
            }
        } catch (error: any) {
            console.error("Create room error:", error);
            setError(
                error.response?.data?.message ||
                error.message ||
                "Failed to create live room. Please try again."
            );
            toast.error(
                error.response?.data?.message ||
                "Failed to create live room. Please try again."
            );
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        setIsOpen(false);
        router.back();
    };

    // Redirect if not logged in
    React.useEffect(() => {
        if (!user?.id) {
            router.push(`/${locale}/auth?mode=login`);
        }
    }, [user, router, locale]);

    if (!user?.id) {
        return null;
    }

    return (
        <Dialog
            open={isOpen}
            onClose={handleClose}
            width="max-w-2xl"
            padding="p-6 sm:p-8"
            backgroundClassName="bg-org-light"
        >
            <div>
                <h2 className="text-2xl sm:text-3xl font-semibold text-center mb-6 text-gray-800">
                    Create live room
                </h2>

                {error && (
                    <div className="bg-red-100/80 border border-red-400/50 text-red-700 px-4 py-3 rounded mb-4 text-sm">
                        {error}
                    </div>
                )}

                <form className="space-y-5" onSubmit={handleSubmit}>
                    {/* Room title */}
                    <div>
                        <label
                            htmlFor="title"
                            className="block text-sm font-medium text-gray-700 mb-2"
                        >
                            Room title
                        </label>
                        <input
                            id="title"
                            name="title"
                            type="text"
                            required
                            value={formData.title}
                            onChange={handleChange}
                            className="appearance-none block w-full px-4 py-3 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                            placeholder="Enter room title"
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label
                            htmlFor="description"
                            className="block text-sm font-medium text-gray-700 mb-2"
                        >
                            Description (optional)
                        </label>
                        <textarea
                            id="description"
                            name="description"
                            rows={3}
                            value={formData.description}
                            onChange={handleChange}
                            className="appearance-none block w-full px-4 py-3 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary bg-white resize-none"
                            placeholder="Enter description (optional)"
                        />
                    </div>

                    {/* Date & time */}
                    <div>
                        <label
                            htmlFor="scheduledDateTime"
                            className="block text-sm font-medium text-gray-700 mb-2"
                        >
                            Date & time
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
                            Max participants (optional)
                        </label>
                        <input
                            id="maxParticipants"
                            name="maxParticipants"
                            type="number"
                            min="1"
                            value={formData.maxParticipants}
                            onChange={handleChange}
                            className="appearance-none block w-full px-4 py-3 rounded-lg placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                            placeholder="Leave empty for unlimited"
                        />
                    </div>

                    {/* Create button */}
                    <div className="pt-4">
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full px-6 py-3 rounded-lg bg-primary text-white font-semibold hover:bg-primary/90 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? "Creating..." : "Create"}
                        </button>
                    </div>
                </form>
            </div>
        </Dialog>
    );
}


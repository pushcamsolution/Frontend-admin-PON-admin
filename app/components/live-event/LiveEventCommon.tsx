"use client";

import { motion } from "framer-motion";
import React from "react";
import { useTranslations } from "next-intl";
import { FaCalendarAlt, FaUsers, FaGlobe, FaLock, FaCopy, FaCheck } from "react-icons/fa";

export interface LiveEvent {
    id: string;
    livekitRoomName?: string;
    livekitToken?: string;
    livekitUrl?: string;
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
    wheelSettings?: any;
    tokenDetails?: any;
}

interface LiveEventCommonProps {
    event: LiveEvent;
    copied: boolean;
    onCopyLink: () => void;
    children?: React.ReactNode;
}

export default function LiveEventCommon({ event, copied, onCopyLink, children }: LiveEventCommonProps) {
    const t = useTranslations();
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

    return (
        <div className="relative w-full min-h-screen overflow-hidden py-12 px-4 sm:px-6 lg:px-8">
            <div className="background-blur-left" />
            <div className="background-blur-right" />

            <div className="flex items-center justify-center">
                <div className="max-w-3xl w-full bg-org-light py-8 px-6 sm:px-12 rounded-[33px] shadow-md z-10">
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                    >
                        <div className="flex items-center justify-between mb-4">
                            <span
                                className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                                    event.status
                                )}`}
                            >
                                {event.status?.toUpperCase() || "UPCOMING"}
                            </span>
                            <button
                                onClick={onCopyLink}
                                className="flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-gray-100 transition-colors text-sm font-medium"
                            >
                                {copied ? (
                                    <>
                                        <FaCheck className="text-green-600" />
                                        <span>{t("copied")}</span>
                                    </>
                                ) : (
                                    <>
                                        <FaCopy />
                                        <span>{t("copyLink")}</span>
                                    </>
                                )}
                            </button>
                        </div>

                        <h1 className="text-[35px] my-2 font-semibold text-center">
                            {event.title}
                        </h1>

                        {event.description && (
                            <p className="text-center text-gray-600 mb-6">
                                {event.description}
                            </p>
                        )}
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.2 }}
                        className="space-y-4 mb-6"
                    >
                        <div className="flex items-center gap-3 p-4 bg-white rounded-2xl">
                            <FaCalendarAlt className="text-primary text-xl" />
                            <div>
                                <p className="text-sm text-gray-600">{t("scheduledDateTime")}</p>
                                <p className="font-semibold text-gray-800">
                                    {formatDate(event.scheduledDateTime)}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 p-4 bg-white rounded-2xl">
                            {event.isPublic ? (
                                <FaGlobe className="text-primary text-xl" />
                            ) : (
                                <FaLock className="text-primary text-xl" />
                            )}
                            <div>
                                <p className="text-sm text-gray-600">{t("visibility")}</p>
                                <p className="font-semibold text-gray-800">
                                    {event.isPublic ? t("publicEvent") : t("privateEvent")}
                                </p>
                            </div>
                        </div>

                        {event.maxParticipants && (
                            <div className="flex items-center gap-3 p-4 bg-white rounded-2xl">
                                <FaUsers className="text-primary text-xl" />
                                <div>
                                    <p className="text-sm text-gray-600">{t("participants")}</p>
                                    <p className="font-semibold text-gray-800">
                                        {event.currentParticipants || 0} / {event.maxParticipants} {t("max")}
                                    </p>
                                </div>
                            </div>
                        )}

                        {event.createdBy && (
                            <div className="flex items-center gap-3 p-4 bg-white rounded-2xl">
                                <div>
                                    <p className="text-sm text-gray-600">{t("createdBy")}</p>
                                    <p className="font-semibold text-gray-800">
                                        {event.createdBy.name || event.createdBy.email}
                                    </p>
                                </div>
                            </div>
                        )}
                    </motion.div>

                    {children}
                </div>
            </div>
        </div>
    );
}


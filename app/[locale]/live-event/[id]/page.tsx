"use client";

import { useParams, useRouter } from "next/navigation";
import React, { useState, useEffect, useMemo } from "react";
import { toast } from "react-toastify";
import { useTranslations } from "next-intl";
import { useAppSelector } from "../../../store/hooks";
import LiveEventHost from "../../../components/live-event/LiveEventHost";
import LiveEventParticipant from "../../../components/live-event/LiveEventParticipant";
import { LiveEvent } from "../../../components/live-event/LiveEventCommon";
import { apiService } from "../../../lib/apiService";
import Chat from "@/app/components/Chat";
import SocialShareWidget from "../../../components/live-event/SocialShareWidget";

export default function LiveEventPage() {
    const params = useParams();
    const router = useRouter();
    const t = useTranslations();
    const eventId = params?.id as string;
    const token = useAppSelector((state) => state.auth.token);
    const user = useAppSelector((state) => state.auth.loginResponse);

    const [event, setEvent] = useState<LiveEvent | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [copied, setCopied] = useState(false);

    // Set auth token when token changes
    useEffect(() => {
        if (token) {
            apiService.setAuthToken(token);
        } else {
            apiService.clearAuthToken();
        }
    }, [token]);

    useEffect(() => {
        if (eventId) {
            fetchEvent();
        }
    }, [eventId, token]);

    // Update document title when event is loaded
    useEffect(() => {
        if (event?.title) {
            document.title = `${event.title} | Pot of Names`;
        } else {
            document.title = "Live Event | Pot of Names";
        }
    }, [event?.title]);

    const handleUpdateEvent = (data: any) => {
        const mappedEvent: LiveEvent = {
            id: data._id || data.id,
            livekitRoomName: data.livekitRoomName,
            livekitToken: data.livekitToken,
            livekitUrl: data.livekitUrl,
            title: data.title || '',
            description: data.description,
            scheduledDateTime: data.scheduledAt || data.scheduledDateTime,
            maxParticipants: data.maxParticipants,
            isPublic: data.isPublic ?? true, // Default to true if not provided
            status: data.status || 'upcoming',
            createdAt: data.createdAt || '',
            createdBy: data.hostId ? {
                id: data.hostId._id || data.hostId.id,
                name: data.hostId.fullName || '',
                email: data.hostId.email || '',
            } : undefined,
            hostId: data.hostId ? {
                id: data.hostId._id || data.hostId.id,
                fullName: data.hostId.fullName,
                name: data.hostId.fullName,
                email: data.hostId.email || '',
                userType: data.hostId.userType,
                imageUrl: data.hostId.imageUrl,
            } : undefined,
            currentParticipants: data.participantIds?.length || 0,
            eventUrl: data.eventUrl,
            wheelSettings: data.wheelSettings,
            tokenDetails: data.tokenDetails,
        };
        setEvent(mappedEvent);
    }

    const fetchEvent = async () => {
        setIsLoading(true);
        setError("");

        try {
            const response = await apiService.get(`/live-rooms/${eventId}`);

            if (response?.data) {
                const data = response.data;
                // // Map API response to LiveEvent interface
                handleUpdateEvent(data);
            } else {
                throw new Error(t("eventNotFound"));
            }
        } catch (error: any) {
            console.error("Fetch event error:", error);
            setError(
                error?.message ||
                error?.data?.message ||
                t("failedToLoadLiveEvent")
            );
            if (error?.status === 404) {
                setError(t("eventNotFound"));
            }
        } finally {
            setIsLoading(false);
        }
    };

    const copyEventLink = () => {
        if (typeof window !== "undefined") {
            const eventUrl = `${window.location.origin}${window.location.pathname}`;
            navigator.clipboard.writeText(eventUrl);
            setCopied(true);
            toast.success(t("eventLinkCopiedToClipboard"));
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleEventUpdate = () => {
        // Refetch event data after updates
        fetchEvent();
    };

    // Determine if user is the host
    const isHost = useMemo(() => {
        const userId = user?.userId
        return userId && event?.hostId?.id && userId === event.hostId.id;
    }, [user, event]);

    const isLive = useMemo(() => {
        return event?.status?.toLowerCase() === "live";
    }, [event]);

    if (isLoading) {
        return (
            <div className="relative w-full min-h-screen overflow-hidden py-12 px-4 sm:px-6 lg:px-8">
                <div className="background-blur-left" />
                <div className="background-blur-right" />
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                        <p className="text-white">{t("loadingEvent")}</p>
                    </div>
                </div>
            </div>
        );
    }

    if (error && !event) {
        return (
            <div className="relative w-full min-h-screen overflow-hidden py-12 px-4 sm:px-6 lg:px-8">
                <div className="background-blur-left" />
                <div className="background-blur-right" />
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="max-w-md w-full bg-org-light py-8 px-6 sm:px-12 rounded-[33px] shadow-md z-10 text-center">
                        <h2 className="text-2xl font-semibold mb-4 text-red-600">{t("error")}</h2>
                        <p className="text-gray-700 mb-6">{error}</p>
                        <button
                            onClick={() => router.push("/")}
                            className="px-6 py-3 rounded-full bg-primary text-white font-semibold hover:bg-primary/90 transition-colors duration-200"
                        >
                            {t("goHome")}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (!event) {
        return null;
    }

    // Get event URL for sharing
    const eventUrl = typeof window !== "undefined" ? window.location.href : "";

    // Render host or participant view based on user role
    if (isHost) {
        return (
            <>
                <LiveEventHost
                    event={event}
                    copied={copied}
                    onCopyLink={copyEventLink}
                    onEventUpdate={handleEventUpdate}
                    handleUpdateEvent={handleUpdateEvent}
                    userId={user?.userId}
                />
                <SocialShareWidget
                    eventTitle={event.title}
                    eventUrl={eventUrl}
                    eventDescription={event.description || t("joinThisAmazingLiveEvent")}
                />
                {isLive &&
                    <Chat conversationId={event.id} />
                }
            </>
        );
    }

    return (
        <>
            <LiveEventParticipant
                event={event}
                copied={copied}
                onCopyLink={copyEventLink}
                userId={user?.userId}
                isLive={isLive}
            />
            <SocialShareWidget
                eventTitle={event.title}
                eventUrl={eventUrl}
                eventDescription={event.description || t("joinThisAmazingLiveEvent")}
            />
            {isLive &&
                <Chat conversationId={event.id} />
            }
        </>
    );
}


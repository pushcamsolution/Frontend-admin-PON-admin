"use client";

import { useParams } from "next/navigation";
import React, { useState, useEffect } from "react";
import { apiService } from "../../../../lib/apiService";
import { useAppSelector } from "../../../../store/hooks";
import { EditAllSettingProvider } from "../../../../context/EditAllSettingContext";
import EditPanel from "../../../../components/Edit";
import { useEditAllSetting } from "../../../../context/EditAllSettingContext";

export default function LiveEventWheelEditPage() {
    const params = useParams();
    const eventId = params?.id as string;
    const token = useAppSelector((state: any) => state.auth.token);
    const [eventData, setEventData] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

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
            fetchEventData();
        }
    }, [eventId, token]);

    const fetchEventData = async () => {
        setIsLoading(true);
        try {
            const response = await apiService.get(`/live-rooms/${eventId}`);
            if (response?.data) {
                const data = response.data;
                // Map wheelSettings to eventData format
                const mappedEventData = {
                    entriesSettings: data.wheelSettings?.entriesSettings || {
                        entries: [],
                        result: [],
                        maxEntries: 100,
                        entriesToDisplay: 14,
                    },
                    duringSpinSettings: data.wheelSettings?.duringSpinSettings || {
                        spinTime: 5,
                        shuffleTime: 5,
                        speed: "medium",
                        shuffleBeforeSpin: false,
                        music: "/sounds/spin/default.mp3",
                        volume: 100,
                        isMuted: true,
                    },
                    afterSpinSettings: data.wheelSettings?.afterSpinSettings || {
                        music2: "/sounds/winner/default.mp3",
                        volume2: 100,
                        isMuted2: true,
                        displayMessageAfterSpin: "Congratulations!",
                        autoRemoveCheck: false,
                        confetti: "none",
                    },
                    appearanceSettings: data.wheelSettings?.appearanceSettings || {
                        basicWheelArrowSelection: "basic-arrow-0.svg",
                        basicWheelPaletteSelect: 0,
                        customPaletteColors: {},
                        premiumWheelSelect: "",
                        threeDWheelSelect: "",
                        appearanceActiveTab: "basicWheel",
                        wheelSize: "small",
                        logoSize: "1x",
                        arrowPosition: "3",
                        selectedRim: "rim.png",
                        selectedLogo: "CenterCircle.png",
                        selectedArrow: "Needle.png",
                        selectedStand: "stand.png",
                        hideWheelStand: false,
                        hideWheelLogo: false,
                        hideWheelRim: false,
                        hideTitle: false,
                        spinDirection: "clockwise",
                        idleSpinEnabled: true,
                        wheelType: "premium",
                    },
                };
                setEventData(mappedEventData);
            }
        } catch (error) {
            console.error("Error fetching event data:", error);
        } finally {
            setIsLoading(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-100">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                    <p>Loading...</p>
                </div>
            </div>
        );
    }

    return (
        <EditAllSettingProvider isLiveEvent={true} eventData={eventData} eventId={eventId}>
            <WheelEditContent />
        </EditAllSettingProvider>
    );
}

function WheelEditContent() {
    const params = useParams();
    const eventId = params?.id as string;
    const {
        entriesSettings,
        updateEntriesSettings,
        appearanceSettings,
        updateAppearanceSettings,
        duringSpinSettings,
        afterSpinSettings,
    } = useEditAllSetting();

    const sendSaveMessage = (data: any) => {
        // Send message to parent window when save is successful
        if (typeof window !== "undefined" && window.opener) {
            // Use a small delay to ensure context is updated
            setTimeout(() => {
                if (window.opener && !window.closed) {
                    console.log("sending message to parent window", data)
                    window.opener.postMessage({
                        type: 'WHEEL_SETTINGS_SAVED',
                        eventId: eventId,
                        settings: data
                    }, window.location.origin);
                }
            }, 150);
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 p-4">
            <div className="max-w-7xl mx-auto">
                <EditPanel
                    result={entriesSettings.result}
                    setIsCustomizeOpen={(value: boolean, data: any) => {
                        // When closing (after save), send message and close the window
                        if (!value && typeof window !== "undefined") {
                            // Send save message to parent window
                            sendSaveMessage(data);
                            // Close window after sending message
                            setTimeout(() => {
                                window.close();
                            }, 300);
                        }
                    }}
                    entries={entriesSettings.entries}
                    setEntries={(value: string[]) => updateEntriesSettings('entries', value)}
                    maxEntries={entriesSettings.maxEntries}
                    setMaxEntries={(value: number) => updateEntriesSettings('maxEntries', value)}
                    entriesToDisplay={entriesSettings.entriesToDisplay}
                    setEntriesToDisplay={(value: number) => updateEntriesSettings('entriesToDisplay', value)}
                    wheelType={appearanceSettings.wheelType}
                    setWheelType={(value: string) => updateAppearanceSettings('wheelType', value)}
                />
            </div>
        </div>
    );
}


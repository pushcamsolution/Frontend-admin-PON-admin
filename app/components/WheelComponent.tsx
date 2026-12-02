"use client";
import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useParams, useRouter } from "next/navigation";
import { Wheels } from "./Wheels";
import EditPanel from "./Edit";
import Dialog from "./Dialog";
import { MdArrowBack, MdMenu } from "react-icons/md";
import { participantsName } from "../common/data";
import { useEditAllSetting } from "../context/EditAllSettingContext";
import { useAuth } from "../context/AuthContext";
import { useTranslations } from "next-intl";

const EditAllSettingProvider = dynamic(
  () =>
    import("../context/EditAllSettingContext").then((mod) => ({
      default: mod.EditAllSettingProvider,
    })),
  {
    ssr: false,
  },
);

interface WheelComponentProps {
  wheelId?: string;
  showCustomizeButton?: boolean;
  className?: string;
  isLiveEvent?: boolean;
  eventData?: any;
  eventId?: string;
  handleUpdateWheelSettings?: ((settings: any) => void) | null;
}

const WheelContent = ({
  wheelId,
  showCustomizeButton = true,
  isLiveEvent = false,
  eventId,
  handleUpdateWheelSettings,
}: WheelComponentProps) => {
  const {
    isCustomizeOpen,
    setIsCustomizeOpen,
    entriesSettings,
    updateEntriesSettings,
    appearanceSettings,
    updateAppearanceSettings,
    updateDuringSpinSettings,
    updateAfterSpinSettings,
    spinning,
    shuffled,
  } = useEditAllSetting();
  const auth = useAuth();
  const router = useRouter();

  const { setIsProfileOpen } = auth || {};
  const t = useTranslations();
  const params = useParams();
  const locale = (params?.locale as string) || "en";
  const [headerHeight, setHeaderHeight] = useState(0);

  useEffect(() => {
    // Don't fetch from localStorage if it's a live event (data comes from eventData)
    if (isLiveEvent) {
      return;
    }

    if (typeof window !== "undefined") {
      // Use wheelId-specific config key if wheelId is provided
      const configKey = wheelId ? `config_${wheelId}` : "config";
      const config = localStorage.getItem(configKey);
      if (config) {
        const parsedConfig = JSON.parse(config);
        updateEntriesSettings({
          entries: parsedConfig?.entry?.entries || participantsName,
          result: parsedConfig?.entry?.winners || [],
        });
      } else {
        updateEntriesSettings({ entries: participantsName });
      }
    } else {
      updateEntriesSettings({ entries: participantsName });
    }
  }, [updateEntriesSettings, wheelId, isLiveEvent]);

  useEffect(() => {
    // Calculate header height dynamically
    const updateHeaderHeight = () => {
      const header = document.querySelector("header");
      if (header) setHeaderHeight(header.offsetHeight);
    };

    updateHeaderHeight();
    window.addEventListener("resize", updateHeaderHeight);
    return () => window.removeEventListener("resize", updateHeaderHeight);
  }, []);

  useEffect(() => {
    // Listen for save events from the popup window (for live events)
    if (!isLiveEvent || typeof window === "undefined") {
      return;
    }

    const handleMessage = (event: MessageEvent) => {
      // Verify the message is from the same origin
      if (event.origin !== window.location.origin) {
        return;
      }
      // Check if it's a wheel save event
      if (
        event.data &&
        event.data.type === "WHEEL_SETTINGS_SAVED" &&
        event.data.eventId === eventId
      ) {
        // Refresh the wheel data by updating from context
        // The context will be updated when the page refetches or we can trigger a refresh
        if (event.data.settings) {
          // Update entries settings if provided
          if (event.data.settings.entriesSettings) {
            updateEntriesSettings(event.data.settings.entriesSettings);
          }
          // Update appearance settings if provided
          if (event.data.settings.appearanceSettings) {
            updateAppearanceSettings(event.data.settings.appearanceSettings);
          }
          if (event.data.settings.duringSpinSettings) {
            updateDuringSpinSettings(event.data.settings.duringSpinSettings);
          }
          if (event.data.settings.afterSpinSettings) {
            updateAfterSpinSettings(event.data.settings.afterSpinSettings);
          }
          handleUpdateWheelSettings?.(event.data.settings);
        }
        // Optionally trigger a page refresh or data refetch here
        // For now, the context update should be enough
        console.log("Wheel settings saved successfully, updating display");
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [isLiveEvent, eventId, updateEntriesSettings, updateAppearanceSettings]);

  return (
    <>
      <div
        className="flex flex-col justify-between item-start"
        style={{ minHeight: `calc(100vh - ${headerHeight}px)` }}
      >
        {showCustomizeButton && (
          <div className="mx-auto w-full max-w-7xl px-3 sm:px-4 md:px-6 lg:px-8">
            <div className="flex flex-col-reverse items-start justify-start gap-3 py-2">
              {/* Back Button */}
              <button
                type="button"
                onClick={() => router.back()}
                className="flex cursor-pointer items-center gap-2 text-sm font-medium text-white transition"
              >
                <MdArrowBack size={20} />
                <span className="text-xs sm:text-base">Back</span>
              </button>

              {/* Customize Button */}
              <button
                type="button"
                onClick={() => {
                  if (spinning || shuffled) return;

                  if (isLiveEvent && eventId) {
                    const url = `/${locale}/live-event/${eventId}/wheel-edit`;
                    window.open(
                      url,
                      "wheel-edit",
                      "width=1200,height=800,scrollbars=yes,resizable=yes",
                    );
                  } else {
                    setIsCustomizeOpen(true);
                    setIsProfileOpen(false);
                  }
                }}
                className="cursor-pointer text-white text-sm sm:text-base uppercase flex items-center gap-1 sm:gap-2 py-2 sm:py-0"
              >
                <MdMenu size={24} />
                <span className="text-xs sm:text-base">{t("customize")}</span>
              </button>
            </div>
          </div>
        )}
        <Wheels />
        {/* Only show edit Dialog if showCustomizeButton is true and NOT a live event (host view) */}
        {/* For live events, the EditPanel opens in a new window */}
        {showCustomizeButton && !isLiveEvent && (
          <Dialog
            width="w-[95vw] sm:w-[90vw] md:w-[800px]"
            padding="p-0"
            open={isCustomizeOpen}
            onClose={() => setIsCustomizeOpen(false)}
          >
            <EditPanel
              result={entriesSettings.result}
              setIsCustomizeOpen={setIsCustomizeOpen}
              entries={entriesSettings.entries}
              setEntries={(value: string[]) =>
                updateEntriesSettings("entries", value)
              }
              maxEntries={entriesSettings.maxEntries}
              setMaxEntries={(value: number) =>
                updateEntriesSettings("maxEntries", value)
              }
              entriesToDisplay={entriesSettings.entriesToDisplay}
              setEntriesToDisplay={(value: number) =>
                updateEntriesSettings("entriesToDisplay", value)
              }
              wheelType={appearanceSettings.wheelType}
              setWheelType={(value: string) =>
                updateAppearanceSettings("wheelType", value)
              }
            />
          </Dialog>
        )}
      </div>
    </>
  );
};

export const WheelComponent = ({
  wheelId,
  showCustomizeButton = true,
  className,
  isLiveEvent = false,
  eventData = null,
  eventId,
  handleUpdateWheelSettings,
}: WheelComponentProps) => {
  return (
    <div className={className}>
      <EditAllSettingProvider
        isLiveEvent={isLiveEvent}
        eventData={eventData}
        eventId={eventId}
      >
        <WheelContent
          wheelId={wheelId}
          showCustomizeButton={showCustomizeButton}
          isLiveEvent={isLiveEvent}
          eventId={eventId}
          handleUpdateWheelSettings={handleUpdateWheelSettings}
        />
      </EditAllSettingProvider>
    </div>
  );
};

export default WheelComponent;

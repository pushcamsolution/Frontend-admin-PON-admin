import { WinnerSoundEffects } from "@/app/common/sounds";
import { ConfettiEffects } from "@/app/common/confetti";
import { useEditAllSetting } from "@/app/context/EditAllSettingContext";
import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";

export default function AfterSpinSettings({
  afterSpinSettings: propAfterSpinSettings,
  updateAfterSpinSettings: propUpdateAfterSpinSettings,
}: {
  afterSpinSettings?: any;
  updateAfterSpinSettings?: any;
} = {}) {
  const t = useTranslations();
  const context = useEditAllSetting();
  const {
    afterSpinSettings: contextAfterSpinSettings,
    updateAfterSpinSettings: contextUpdateAfterSpinSettings,
    audioRef2,
  } = context;
  
  // Use props if provided, otherwise use context
  const afterSpinSettings = propAfterSpinSettings ?? contextAfterSpinSettings;
  const updateAfterSpinSettings = propUpdateAfterSpinSettings ?? contextUpdateAfterSpinSettings;
  const [showConfettiPreview, setShowConfettiPreview] = useState(false);
  const confettiVideoRef = useRef<HTMLVideoElement | null>(null);
  
  // Use ref to store the update function to avoid dependency issues
  const updateAfterSpinSettingsRef = useRef(updateAfterSpinSettings);
  useEffect(() => {
    updateAfterSpinSettingsRef.current = updateAfterSpinSettings;
  }, [updateAfterSpinSettings]);
  
  // Initialize audio when music2 changes
  useEffect(() => {
    audioRef2.current = new Audio(afterSpinSettings.music2);
    // Only update isMuted2 if it's not already true to avoid unnecessary state updates
    if (!afterSpinSettings.isMuted2) {
      updateAfterSpinSettingsRef.current('isMuted2', true);
    }
    audioRef2.current.pause();
    audioRef2.current.currentTime = 0;

    if (audioRef2.current) {
      const handleEnded = () => {
        updateAfterSpinSettingsRef.current('isMuted2', true);
      };
      audioRef2.current.addEventListener("ended", handleEnded);
      
      return () => {
        if (audioRef2.current) {
          audioRef2.current.removeEventListener("ended", handleEnded);
          audioRef2.current.pause();
          audioRef2.current = null;
        }
      };
    }
    return () => {
      if (audioRef2.current) {
        audioRef2.current.pause();
        audioRef2.current = null;
      }
    };
  }, [afterSpinSettings.music2]); // Only depend on music2 - this prevents infinite loops

  useEffect(() => {
    if (audioRef2.current) {
      audioRef2.current.volume = afterSpinSettings.volume2 / 100;
    }
  }, [afterSpinSettings.volume2]);

  // Toggle mute state and audio playback
  const handlePlay = () => {
    updateAfterSpinSettings('isMuted2', !afterSpinSettings.isMuted2);
    if (audioRef2.current) {
      if (!afterSpinSettings.isMuted2) {
        audioRef2.current.pause();
        audioRef2.current.currentTime = 0;
      } else {
        audioRef2.current.play().catch((error: any) => {
          console.error("Audio playback failed:", error);
        });
      }
    }
  };

  // Handle confetti preview
  const handleConfettiPreview = () => {
    if (!afterSpinSettings.confetti || afterSpinSettings.confetti === "") {
      return;
    }
    setShowConfettiPreview(true);
    // Reset and play video when preview opens
    setTimeout(() => {
      if (confettiVideoRef.current) {
        confettiVideoRef.current.currentTime = 0;
        confettiVideoRef.current.play().catch((error: any) => {
          console.error("Confetti video playback failed:", error);
        });
      }
    }, 100);
  };

  // Reset video when confetti changes
  useEffect(() => {
    if (confettiVideoRef.current) {
      confettiVideoRef.current.load();
    }
  }, [afterSpinSettings.confetti]);

  return (
    <div className="p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
      {/* Winner Music */}
      <div>
        <label className="block text-base sm:text-lg font-semibold mb-2">
          {t("winnerMusic")}
        </label>
        <div className="flex items-center gap-3">
          <select
            value={afterSpinSettings.music2}
            onChange={(e) => updateAfterSpinSettings('music2', e.target.value)}
            className="flex-1 border border-[#d14e30] rounded-lg px-3 py-2 sm:py-3 focus:outline-none focus:ring-2 focus:ring-[#d14e30] bg-white text-sm sm:text-base"
          >
            {WinnerSoundEffects.map((x, index) => (
              <option key={index} value={x.value}>
                {x.label}
              </option>
            ))}
          </select>
          <button
            onClick={handlePlay}
            className="p-2 sm:p-3 bg-[#d14e30] text-white rounded-lg hover:opacity-80 text-sm sm:text-base"
          >
            {afterSpinSettings.isMuted2 ? t("play") : t("pause")}
          </button>
        </div>
      </div>
      {/* Confetti */}
      <div>
        <label className="block text-base sm:text-lg font-semibold mb-2">
          {t("confetti") || "Confetti"}
        </label>
        <div className="flex items-center gap-3">
          <select
            value={afterSpinSettings.confetti}
            onChange={(e) => updateAfterSpinSettings('confetti', e.target.value)}
            className="flex-1 border border-[#d14e30] rounded-lg px-3 py-2 sm:py-3 focus:outline-none focus:ring-2 focus:ring-[#d14e30] bg-white text-sm sm:text-base"
          >
            {ConfettiEffects.map((x, index) => (
              <option key={index} value={x.value}>
                {x.label}
              </option>
            ))}
          </select>
          <button
            onClick={handleConfettiPreview}
            disabled={!afterSpinSettings.confetti || afterSpinSettings.confetti === ""}
            className="p-2 sm:p-3 bg-[#d14e30] text-white rounded-lg hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
          >
            {t("play") || "Play"}
          </button>
        </div>
      </div>
      {/* Volume */}
      {/* <div>
        <label className="block text-lg font-semibold mb-2">{t("volume")}</label>
        <div className="flex justify-between text-xs text-gray-500 pr-12">
          <span>0%</span>
          <span>100%</span>
        </div>
        <div className="flex items-center">
          <input
            type="range"
            min={0}
            max={100}
            value={afterSpinSettings.volume2}
            onChange={(e) => updateAfterSpinSettings('volume2', Number(e.target.value))}
            className="w-full accent-[#d14e30]"
          />
          <span className="px-3 text-[#d14e30] rounded-md">{afterSpinSettings.volume2}%</span>
        </div>
      </div> */}
      <span className="text-base sm:text-lg font-semibold">
        {t("displayMessageAfterSpin")}
      </span>
      <form>
        <div className="flex gap-2 w-full mt-2">
          <input
            required
            maxLength={40}
            type="text"
            value={afterSpinSettings.displayMessageAfterSpin}
            onChange={(e) => updateAfterSpinSettings('displayMessageAfterSpin', e.target.value)}
            placeholder={t("enterMessage")}
            className="w-full bg-white rounded-lg border border-[#D14E30] p-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[#D14E30]"
          />
        </div>
      </form>

      <div>
        <input
          type="checkbox"
          checked={afterSpinSettings.autoRemoveCheck}
          onChange={(e) => updateAfterSpinSettings('autoRemoveCheck', e.target.checked)}
        />
        <span className="text-base sm:text-lg font-semibold ml-2">
          {t("autoRemoveWinner")}
        </span>
      </div>

      {/* Confetti Preview Fullscreen - Rendered via Portal at body level */}
      {typeof window !== "undefined" &&
        showConfettiPreview &&
        afterSpinSettings.confetti &&
        afterSpinSettings.confetti !== "" &&
        createPortal(
          <div className="fixed inset-0 z-[9999] overflow-hidden pointer-events-none">
            <video
              ref={confettiVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
              onEnded={() => setShowConfettiPreview(false)}
            >
              <source src={afterSpinSettings.confetti} type="video/webm" />
            </video>
            <button
              onClick={() => setShowConfettiPreview(false)}
              className="absolute top-4 right-4 bg-white/80 hover:bg-white text-gray-700 hover:text-gray-900 rounded-full w-10 h-10 flex items-center justify-center text-2xl font-bold shadow-lg pointer-events-auto transition-colors z-[10000]"
            >
              ×
            </button>
          </div>,
          document.body
        )}
    </div>
  );
}

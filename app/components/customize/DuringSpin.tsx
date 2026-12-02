import { SpinSoundEffects } from "@/app/common/sounds";
import { useEffect, useRef, useState, useCallback } from "react";
import { useEditAllSetting } from "@/app/context/EditAllSettingContext";
import { useTranslations } from "next-intl";

export default function DuringSpinSettings({
  duringSpinSettings: propDuringSpinSettings,
  updateDuringSpinSettings: propUpdateDuringSpinSettings,
}: {
  duringSpinSettings?: any;
  updateDuringSpinSettings?: any;
} = {}) {
  const t = useTranslations();
  const context = useEditAllSetting();
  const {
    duringSpinSettings: contextDuringSpinSettings,
    updateDuringSpinSettings: contextUpdateDuringSpinSettings,
    audioRef,
  } = context;
  
  // Use props if provided, otherwise use context
  const duringSpinSettings = propDuringSpinSettings ?? contextDuringSpinSettings;
  const updateDuringSpinSettings = propUpdateDuringSpinSettings ?? contextUpdateDuringSpinSettings;
  
  // Use ref to store the update function to avoid dependency issues
  const updateDuringSpinSettingsRef = useRef(updateDuringSpinSettings);
  useEffect(() => {
    updateDuringSpinSettingsRef.current = updateDuringSpinSettings;
  }, [updateDuringSpinSettings]);
  
  // Initialize audio when music changes
  useEffect(() => {
    audioRef.current = new Audio(duringSpinSettings.music);
    // Only update isMuted if it's not already true to avoid unnecessary state updates
    if (!duringSpinSettings.isMuted) {
      updateDuringSpinSettingsRef.current('isMuted', true);
    }
    audioRef.current.pause();
    audioRef.current.currentTime = 0;

    if (audioRef.current) {
      const handleEnded = () => {
        updateDuringSpinSettingsRef.current('isMuted', true);
      };
      audioRef.current.addEventListener("ended", handleEnded);
      
      return () => {
        if (audioRef.current) {
          audioRef.current.removeEventListener("ended", handleEnded);
          audioRef.current.pause();
          audioRef.current = null;
        }
      };
    }
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [duringSpinSettings.music]); // Only depend on music - this prevents infinite loops

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = duringSpinSettings.volume / 100;
    }
  }, [duringSpinSettings.volume]);

  // Toggle mute state and audio playback
  const handlePlay = () => {
    updateDuringSpinSettings('isMuted', !duringSpinSettings.isMuted);
    if (audioRef.current) {
      if (!duringSpinSettings.isMuted) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } else {
        audioRef.current.play().catch((error: any) => {
          console.error("Audio playback failed:", error);
        });
      }
    }
  };

  return (
    <div className="p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
      {/* Spin Time */}
      <div>
        <label className="block text-base sm:text-lg font-semibold mb-2">
          {t("spinTime")}
        </label>
        <div className="flex justify-between text-xs text-gray-500 pr-8 sm:pr-12">
          <span>5 {t("sec")}</span>
          <span>60 {t("sec")}</span>
        </div>
        <div className="flex items-center">
          <input
            type="range"
            min={5}
            max={60}
            value={duringSpinSettings.spinTime}
            onChange={(e) => updateDuringSpinSettings('spinTime', Number(e.target.value))}
            className="w-full accent-[#d14e30]"
          />
          <span className="px-2 sm:px-3 text-[#d14e30] rounded-md text-sm sm:text-base">{duringSpinSettings.spinTime}s</span>
        </div>
      </div>

      {/* Shuffle Time */}
      <div>
        <label className="block text-base sm:text-lg font-semibold mb-2">
          {t("shuffleTime")}
        </label>
        <div className="flex justify-between text-xs text-gray-500 pr-8 sm:pr-12">
          <span>5 {t("sec")}</span>
          <span>30 {t("sec")}</span>
        </div>
        <div className="flex items-center">
          <input
            type="range"
            min={5}
            max={30}
            value={duringSpinSettings.shuffleTime}
            onChange={(e) => updateDuringSpinSettings('shuffleTime', Number(e.target.value))}
            className="w-full accent-[#d14e30]"
          />
          <span className="px-2 sm:px-3 text-[#d14e30] rounded-md text-sm sm:text-base">{duringSpinSettings.shuffleTime}s</span>
        </div>
      </div>

      {/* Spin Speed */}
      <div>
        <label className="block text-base sm:text-lg font-semibold mb-2">
          {t("spinSpeed")}
        </label>
        <div className="flex border border-[#d14e30] rounded-lg overflow-hidden">
          {["slow", "medium", "fast"].map((s) => (
            <button
              key={s}
              onClick={() => updateDuringSpinSettings('speed', s)}
              className={`flex-1 px-3 sm:px-4 py-2 text-[#d14e30] capitalize font-semibold transition text-sm sm:text-base ${duringSpinSettings.speed === s ? "bg-[#d14e30] text-white" : "text-black bg-white"
                }`}
            >
              {t(s)}
            </button>
          ))}
        </div>
      </div>

      {/* Shuffle Before Spin */}
      <div>
        <label className="block text-base sm:text-lg font-semibold mb-2">
          {t("shuffleBeforeSpin")}
        </label>
        <div className="flex border border-[#d14e30] rounded-lg overflow-hidden">
          {[
            { label: t("no"), value: false },
            { label: t("yes"), value: true },
          ].map((opt) => (
            <button
              key={opt.label}
              onClick={() => updateDuringSpinSettings('shuffleBeforeSpin', opt.value)}
              className={`flex-1 px-3 sm:px-4 py-2 text-[#d14e30] font-semibold transition text-sm sm:text-base ${duringSpinSettings.shuffleBeforeSpin === opt.value
                ? "bg-[#d14e30] text-white"
                : "bg-white text-black"
                }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Spin Music */}
      <div>
        <label className="block text-base sm:text-lg font-semibold mb-2">
          {t("spinMusic")}
        </label>
        <div className="flex items-center gap-3">
          <select
            value={duringSpinSettings.music}
            onChange={(e) => updateDuringSpinSettings('music', e.target.value)}
            className="flex-1 border border-[#d14e30] rounded-lg px-3 py-2 sm:py-3 focus:outline-none focus:ring-2 focus:ring-[#d14e30] bg-white text-sm sm:text-base"
          >
            {SpinSoundEffects.map((x, index) => (
              <option key={index} value={x.value}>
                {x.label}
              </option>
            ))}
          </select>
          <button
            onClick={handlePlay}
            className="p-2 sm:p-3 bg-[#d14e30] text-white rounded-lg hover:opacity-80 text-sm sm:text-base"
          >
            {/* <Play className="w-4 h-4" /> */}
            {duringSpinSettings.isMuted ? t("play") : t("pause")}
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
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-full accent-[#d14e30]"
          />
          <span className="px-3 text-[#d14e30] rounded-md">{volume}%</span>
        </div>
      </div> */}
    </div>
  );
}

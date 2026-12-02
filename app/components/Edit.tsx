import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Dialog from "./Dialog";
import ModeOption from "./customize/ModeOption";
import EntriesTextareaWithCSV from "./customize/EntriesTextareaWithCSV";
import DuringSpinSettings from "./customize/DuringSpin";
import AfterSpinSettings from "./customize/AfterSpinSettings";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";
import {
  afterSpinSounds,
  defaultSettingsJSON,
  duringSpinSounds,
} from "../common/data";
import { SpinSoundEffects, WinnerSoundEffects } from "../common/sounds";
import { useEditAllSetting } from "../context/EditAllSettingContext";
import { useTranslations } from "next-intl";
import AppearanceSetting from "./customize/Appearance";
import { useAppSelector } from "../store/hooks";
// import DuringSpinSettings from "./customize/DuringSpin";
// import { Shuffle, List, Cloud } from "lucide-react";

const tabs = [
  "entries",
  "mode",
  "duringSpin",
  "afterSpin",
  "appearance",
] as const;

export default function EditPanel({
  entries,
  setEntries,
  setIsCustomizeOpen,
  result,
  maxEntries,
  setMaxEntries,
  entriesToDisplay,
  setEntriesToDisplay,
  wheelType,
  setWheelType,
}: any) {
  const [activeTab, setActiveTab] = useState("entries");
  const [entriesActiveTab, setEntriesActiveTab] = useState("entries");
  const [listOfNames, setListOfNames] = useState(entries);
  const [showPopupOfResetWheel, setShowPopupOfResetWheel] = useState(false);
  const auth = useAuth();
  const { user, api } = auth || {};
  const [isCloudSaving, setIsCloudSaving] = useState(false);
  const token = useAppSelector((state) => state.auth.token);
  const {
    isCustomizeOpen,
    entriesSettings: contextEntriesSettings,
    updateEntriesSettings: contextUpdateEntriesSettings,
    duringSpinSettings: contextDuringSpinSettings,
    updateDuringSpinSettings: contextUpdateDuringSpinSettings,
    afterSpinSettings: contextAfterSpinSettings,
    updateAfterSpinSettings: contextUpdateAfterSpinSettings,
    appearanceSettings: contextAppearanceSettings,
    updateAppearanceSettings: contextUpdateAppearanceSettings,
    audioRef,
    audioRef2,
    spinning,
    setSpinning,
    rotation,
    setRotation,
    shuffled,
    setShuffled,
    winnerIndex,
    setWinnerIndex,
    wheelDataid,
    entriesDataid,
    saveAppearanceSettings,
    saveDuringSpinSettings,
    saveAfterSpinSettings,
    isLiveEvent,
    saveLiveEventWheelSettings,
  } = useEditAllSetting();
  const tr = useTranslations();

  // Local state for all settings - initialized from context
  const [localDuringSpinSettings, setLocalDuringSpinSettings] = useState(
    () => ({ ...contextDuringSpinSettings }),
  );
  const [localAfterSpinSettings, setLocalAfterSpinSettings] = useState(() => ({
    ...contextAfterSpinSettings,
  }));
  const [localAppearanceSettings, setLocalAppearanceSettings] = useState(
    () => ({ ...contextAppearanceSettings }),
  );
  const [localEntriesSettings, setLocalEntriesSettings] = useState(() => ({
    ...contextEntriesSettings,
  }));
console.log(localEntriesSettings)
  // Local state for mode options
  const [localMaxEntries, setLocalMaxEntries] = useState(maxEntries);
  const [localEntriesToDisplay, setLocalEntriesToDisplay] =
    useState(entriesToDisplay);
  const [localWheelType, setLocalWheelType] = useState(wheelType);

  // Track previous isCustomizeOpen value to only initialize when dialog opens
  const prevIsCustomizeOpenRef = useRef(isCustomizeOpen);
  const isInitializedRef = useRef(false);

  // Initialize local state from context only when dialog opens (transitions from closed to open)
  useEffect(() => {
    // Only initialize when dialog transitions from closed to open, and only once per open
    if (
      isCustomizeOpen &&
      !prevIsCustomizeOpenRef.current &&
      !isInitializedRef.current
    ) {
      setLocalDuringSpinSettings({ ...contextDuringSpinSettings });
      setLocalAfterSpinSettings({ ...contextAfterSpinSettings });
      setLocalAppearanceSettings({ ...contextAppearanceSettings });
      setLocalEntriesSettings({ ...contextEntriesSettings });
      setLocalMaxEntries(maxEntries);
      setLocalEntriesToDisplay(entriesToDisplay);
      setLocalWheelType(wheelType);
      isInitializedRef.current = true;
    }

    // Reset initialization flag when dialog closes
    if (!isCustomizeOpen) {
      isInitializedRef.current = false;
    }

    prevIsCustomizeOpenRef.current = isCustomizeOpen;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCustomizeOpen]); // Only depend on isCustomizeOpen to avoid infinite loops

  // Local update functions - wrapped in useCallback to prevent infinite loops
  const updateLocalDuringSpinSettings = useCallback(
    (updates: any, value?: any) => {
      if (typeof updates === "string") {
        setLocalDuringSpinSettings((prev: any) => ({
          ...prev,
          [updates]: value,
        }));
      } else {
        setLocalDuringSpinSettings((prev: any) => ({ ...prev, ...updates }));
      }
    },
    [],
  );

  const updateLocalAfterSpinSettings = useCallback(
    (updates: any, value?: any) => {
      if (typeof updates === "string") {
        setLocalAfterSpinSettings((prev: any) => ({
          ...prev,
          [updates]: value,
        }));
      } else {
        setLocalAfterSpinSettings((prev: any) => ({ ...prev, ...updates }));
      }
    },
    [],
  );

  const updateLocalAppearanceSettings = useCallback(
    (updates: any, value?: any) => {
      if (typeof updates === "string") {
        setLocalAppearanceSettings((prev: any) => ({
          ...prev,
          [updates]: value,
        }));
      } else {
        setLocalAppearanceSettings((prev: any) => ({ ...prev, ...updates }));
      }
    },
    [],
  );

  const updateLocalEntriesSettings = useCallback(
    (updates: any, value?: any) => {
      if (typeof updates === "string") {
        setLocalEntriesSettings((prev: any) => ({ ...prev, [updates]: value }));
      } else {
        setLocalEntriesSettings((prev: any) => ({ ...prev, ...updates }));
      }
    },
    [],
  );

  const handleReplicateEntries = (e: any) => {
    e.preventDefault();
    const name = e.target.name.value;
    const count = e.target.count.value;
    if (!name || !count) {
      toast.error("Please enter a name and count.");
      return;
    }

    if (
      count < Number(process.env.NEXT_PUBLIC_MIN_ENTRY || 3) ||
      count > Number(localEntriesSettings.maxEntries)
    ) {
      toast.error(
        `Count must be between ${process.env.NEXT_PUBLIC_MIN_ENTRY || 3} and ${
          localEntriesSettings.maxEntries
        }.`,
      );
      return;
    }
    if (name.trim().length > 30) {
      toast.error(
        "Name must be at least 1 character and at most 30 characters.",
      );
      return;
    }
    const replicatedNames = Array.from({ length: count }, () => name);
    setListOfNames((prev: any) => [...prev, ...replicatedNames]);
    e.target.name.value = "";
    e.target.count.value = "";
  };

  const handleCloudSaving = async () => {
    if (!user) {
      toast.error(tr("pleaseLoginToSave"));
      return;
    } else {
      // Validate maxEntries before saving
      const numMaxEntries = Number(localMaxEntries);
      // const minEntry = Number(process.env.NEXT_PUBLIC_MIN_ENTRY || 3);
      // const maxEntry = Number(process.env.NEXT_PUBLIC_MAX_ENTRY || 100);

      // if (
      //   localMaxEntries === "" ||
      //   isNaN(numMaxEntries) ||
      //   numMaxEntries < minEntry ||
      //   numMaxEntries > maxEntry
      // ) {
      //   toast.error(
      //     tr("numberBetween", {
      //       min: minEntry,
      //       max: maxEntry,
      //     }),
      //   );
      //   return;
      // }

      // Validate entriesToDisplay before saving
      const numEntriesToDisplay = Number(localEntriesToDisplay);
      const minEntryToDisplay = Number(
        process.env.NEXT_PUBLIC_MIN_ENTRY_TO_DISPLAY || 3,
      );
      const maxEntryToDisplay = Number(
        process.env.NEXT_PUBLIC_MAX_ENTRY_TO_DISPLAY || 14,
      );

      if (
        localEntriesToDisplay === "" ||
        isNaN(numEntriesToDisplay) ||
        numEntriesToDisplay < minEntryToDisplay ||
        numEntriesToDisplay > maxEntryToDisplay
      ) {
        toast.error(
          tr("numberBetween", {
            min: minEntryToDisplay,
            max: maxEntryToDisplay,
          }),
        );
        return;
      }

      if (!token) {
        toast.error(tr("pleaseLoginToSave"));
        return;
      }

      try {
        setIsCloudSaving(true);
        if (wheelDataid) {
          let a = {
            winnerName: JSON.stringify(localEntriesSettings.result), //
            wheelId: "650cda4ff84f2c1d3b5a9e4a", //
            winnerSongId: (() => {
              // Find in WinnerSoundEffects first, then map to afterSpinSounds id
              const winnerSound = WinnerSoundEffects.find(
                (x) => x.value === localAfterSpinSettings.music2,
              );
              if (winnerSound) {
                // Map value back to afterSpinSounds to get id
                const fullUrl = `https://www.potofnames.com${winnerSound.value}`;
                const matchingSound = afterSpinSounds.find(
                  (x) => x.url === fullUrl,
                );
                return matchingSound?.id || "68d4ea8210808e9f9796a5d3";
              }
              // Fallback: try to find in afterSpinSounds directly (for backward compatibility)
              const fallbackSound = afterSpinSounds.find(
                (x) => x.url === localAfterSpinSettings.music2,
              );
              return fallbackSound?.id || "68d4ea8210808e9f9796a5d3";
            })(), //
            winnerVolume: "" + localAfterSpinSettings.volume2, //
            displayMessage: localAfterSpinSettings.displayMessageAfterSpin, //
            autoRemoveCheck: "" + localAfterSpinSettings.autoRemoveCheck, //
            arrowId: "650cda4ff84f2c1d3b5a9e4a", //
            wheelSize: "large", //
            wheelLogo: "logo.png", //
            logoSize: "medium", //
            wheelDirection: "clockwise", //
            arrowPosition: "top", //
            spinTime: "" + localDuringSpinSettings.spinTime, //
            shuffleTime: "" + localDuringSpinSettings.shuffleTime, //
            spinSpeed: localDuringSpinSettings.speed, //
            shuffleBeforeSpin: "" + localDuringSpinSettings.shuffleBeforeSpin, //
            spinMusicId: (() => {
              // Find in SpinSoundEffects first, then map to duringSpinSounds id
              const spinSound = SpinSoundEffects.find(
                (x) => x.value === localDuringSpinSettings.music,
              );
              if (spinSound) {
                // Map value back to duringSpinSounds to get id
                const fullUrl = `https://www.potofnames.com${spinSound.value}`;
                const matchingSound = duringSpinSounds.find(
                  (x) => x.url === fullUrl,
                );
                return matchingSound?.id || "68d4ea8210808e9f9796a5d3";
              }
              // Fallback: try to find in duringSpinSounds directly (for backward compatibility)
              const fallbackSound = duringSpinSounds.find(
                (x) => x.url === localDuringSpinSettings.music,
              );
              return fallbackSound?.id || "68d4ea8210808e9f9796a5d3";
            })(), //
            spinVolume: "" + localDuringSpinSettings.volume, //
            mode: "wheel", //
            max: "" + numMaxEntries, //
            entireDisplay: "" + numEntriesToDisplay, //
            from: "2025-09-01",
            to: "2025-09-30",
            rimsId: "650cda4ff84f2c1d3b5a9e4a",
            logoId: "650cda4ff84f2c1d3b5a9e4a",
            standId: "650cda4ff84f2c1d3b5a9e4a",
            hideWheelStand: true,
            hideWheelLogo: true,
            hideWheelRim: true,
            hideWheelTitle: true,
            type: "basic",
          };

          // return;
          api.defaults.headers.common["Authorization"] = `Bearer ${token}`;

          const response = await api.put(
            `/user-wheel-appearance/${wheelDataid}`,
            a,
          );
        } else {
          let a = {
            winnerName: JSON.stringify(localEntriesSettings.result),
            wheelId: "650cda4ff84f2c1d3b5a9e4a",
            winnerSongId: (() => {
              // Find in WinnerSoundEffects first, then map to afterSpinSounds id
              const winnerSound = WinnerSoundEffects.find(
                (x) => x.value === localAfterSpinSettings.music2,
              );
              if (winnerSound) {
                // Map value back to afterSpinSounds to get id
                const fullUrl = `https://www.potofnames.com${winnerSound.value}`;
                const matchingSound = afterSpinSounds.find(
                  (x) => x.url === fullUrl,
                );
                return matchingSound?.id || "68d4ea8210808e9f9796a5d3";
              }
              // Fallback: try to find in afterSpinSounds directly (for backward compatibility)
              const fallbackSound = afterSpinSounds.find(
                (x) => x.url === localAfterSpinSettings.music2,
              );
              return fallbackSound?.id || "68d4ea8210808e9f9796a5d3";
            })(),
            winnerVolume: "" + localAfterSpinSettings.volume2,
            displayMessage: localAfterSpinSettings.displayMessageAfterSpin,
            autoRemoveCheck: "" + localAfterSpinSettings.autoRemoveCheck,
            arrowId: "650cda4ff84f2c1d3b5a9e4a",
            wheelSize: "large",
            wheelLogo: "logo.png",
            logoSize: "medium",
            wheelDirection: "clockwise",
            arrowPosition: "top",
            spinTime: "" + localDuringSpinSettings.spinTime,
            shuffleTime: "" + localDuringSpinSettings.shuffleTime,
            spinSpeed: localDuringSpinSettings.speed,
            shuffleBeforeSpin: "" + localDuringSpinSettings.shuffleBeforeSpin,
            spinMusicId: (() => {
              // Find in SpinSoundEffects first, then map to duringSpinSounds id
              const spinSound = SpinSoundEffects.find(
                (x) => x.value === localDuringSpinSettings.music,
              );
              if (spinSound) {
                // Map value back to duringSpinSounds to get id
                const fullUrl = `https://www.potofnames.com${spinSound.value}`;
                const matchingSound = duringSpinSounds.find(
                  (x) => x.url === fullUrl,
                );
                return matchingSound?.id || "68d4ea8210808e9f9796a5d3";
              }
              // Fallback: try to find in duringSpinSounds directly (for backward compatibility)
              const fallbackSound = duringSpinSounds.find(
                (x) => x.url === localDuringSpinSettings.music,
              );
              return fallbackSound?.id || "68d4ea8210808e9f9796a5d3";
            })(),
            spinVolume: "" + localDuringSpinSettings.volume,
            mode: "wheel",
            max: "" + numMaxEntries,
            entireDisplay: "" + numEntriesToDisplay,
            from: "2025-09-01",
            to: "2025-09-30",
            rimsId: "650cda4ff84f2c1d3b5a9e4a",
            logoId: "650cda4ff84f2c1d3b5a9e4a",
            standId: "650cda4ff84f2c1d3b5a9e4a",
            hideWheelStand: true,
            hideWheelLogo: true,
            hideWheelRim: true,
            hideWheelTitle: true,
            type: "basic",
          };

          // return;
          api.defaults.headers.common["Authorization"] = `Bearer ${token}`;

          const response = await api.post(`/user-wheel-appearance`, a);
        }

        const filteredArr = listOfNames
          .map((item: string) => item.trim()) // Trim spaces from all strings
          .filter((item: string) => item !== "");

        if (
          filteredArr.length < Number(process.env.NEXT_PUBLIC_MIN_ENTRY || 3) ||
          filteredArr.length > numMaxEntries
        ) {
          toast.error(
            tr("namesCountMustBeBetween", {
              min: process.env.NEXT_PUBLIC_MIN_ENTRY || 3,
              max: numMaxEntries,
            }),
          );

          return;
        }

        let a = {
          members: filteredArr.map((item: string) => ({ name: item })),
        };

        if (entriesDataid) {
          // return;
          api.defaults.headers.common["Authorization"] = `Bearer ${token}`;

          const response = await api.put(`/entries/${entriesDataid}`, {
            type: "update",
            ...a,
          });
        } else {
          // return;
          api.defaults.headers.common["Authorization"] = `Bearer ${token}`;

          const response = await api.post(`/entries`, a);
        }
        setEntries(filteredArr);

        // Sync local state to context after successful save
        contextUpdateEntriesSettings({
          entries: filteredArr,
          maxEntries: numMaxEntries,
          entriesToDisplay: numEntriesToDisplay,
        });
        contextUpdateDuringSpinSettings(localDuringSpinSettings);
        contextUpdateAfterSpinSettings(localAfterSpinSettings);
        contextUpdateAppearanceSettings(localAppearanceSettings);

        // If it's a live event, also save to the live event API with local state
        if (isLiveEvent) {
          try {
            await saveLiveEventWheelSettings({
              entriesSettings: {
                ...localEntriesSettings,
                entries: filteredArr,
                maxEntries: numMaxEntries,
                entriesToDisplay: numEntriesToDisplay,
              },
              duringSpinSettings: localDuringSpinSettings,
              afterSpinSettings: localAfterSpinSettings,
              appearanceSettings: localAppearanceSettings,
            });
          } catch (error) {
            console.error("Error saving live event settings:", error);
            // Don't fail the entire save if live event save fails, but show error
            toast.error(tr("failedToSaveToCloud"));
          }
        }

        setIsCloudSaving(false);
        toast.success(tr("savedSuccessfully"));
        setIsCustomizeOpen(false);
      } catch (error) {
        setIsCloudSaving(false);
        toast.error(tr("failedToSaveToCloud"));
      }
    }
  };

  const handleSave = async () => {
    if (user) {
      return;
    }

    // Validate maxEntries before saving
    // if (localWheelType === "pot") {
    //   const numMaxEntries = Number(localMaxEntries);
    //   const minEntry = Number(3);
    //   const maxEntry = Number(45);

    //   if (
    //     localMaxEntries === "" ||
    //     isNaN(numMaxEntries) ||
    //     numMaxEntries < minEntry ||
    //     numMaxEntries > maxEntry
    //   ) {
    //     toast.error(
    //       tr("numberBetween", {
    //         min: minEntry,
    //         max: maxEntry,
    //       })
    //     );
    //     return;
    //   }
    // }
    // Validate entriesToDisplay before saving
    const numEntriesToDisplay = Number(localEntriesToDisplay);
    const minEntryToDisplay = Number(
      process.env.NEXT_PUBLIC_MIN_ENTRY_TO_DISPLAY || 3,
    );
    const maxEntryToDisplay = Number(
      process.env.NEXT_PUBLIC_MAX_ENTRY_TO_DISPLAY || 14,
    );

    if (
      localEntriesToDisplay === "" ||
      isNaN(numEntriesToDisplay) ||
      numEntriesToDisplay < minEntryToDisplay ||
      numEntriesToDisplay > maxEntryToDisplay
    ) {
      toast.error(
        tr("numberBetween", {
          min: minEntryToDisplay,
          max: maxEntryToDisplay,
        }),
      );
      return;
    }

    const filteredArr = listOfNames
      .map((item: string) => item.trim()) // Trim spaces from all strings
      .filter((item: string) => item !== "");
    if (filteredArr.length < 3) {
      toast.error(tr("pleaseEnterAtLeastThreeNames"));
      return;
    }
    const config = defaultSettingsJSON;

    config.entry.entries = filteredArr;
    config.entry.winners = result;

    // if (filteredArr.length < minEntry || filteredArr.length > maxEntry) {
    //   toast.error(
    //     tr("namesCountMustBeBetween", {
    //       min: minEntry,
    //       max: maxEntry,
    //     })
    //   );

    //   return;
    // }
    // Don't save to localStorage if it's a live event
    if (!isLiveEvent) {
      localStorage.setItem("config", JSON.stringify(config));
    }
    setEntries(filteredArr);

    // Sync local state to context
    contextUpdateEntriesSettings({
      entries: filteredArr,
      maxEntries: Number(localMaxEntries),
      entriesToDisplay: numEntriesToDisplay,
    });
    contextUpdateDuringSpinSettings(localDuringSpinSettings);
    contextUpdateAfterSpinSettings(localAfterSpinSettings);
    contextUpdateAppearanceSettings(localAppearanceSettings);

    // Update parent component state
    setMaxEntries(localMaxEntries);
    setEntriesToDisplay(localEntriesToDisplay);
    setWheelType(localWheelType);

    // If it's a live event, save to the API with local state
    let data = {
      entriesSettings: {
        ...localEntriesSettings,
        entries: filteredArr,
        maxEntries: Number(localMaxEntries),
        entriesToDisplay: numEntriesToDisplay,
      },
      duringSpinSettings: localDuringSpinSettings,
      afterSpinSettings: localAfterSpinSettings,
      appearanceSettings: localAppearanceSettings,
    };
    console.log("data", data);
    if (isLiveEvent) {
      try {
        await saveLiveEventWheelSettings(data);
      } catch (error) {
        console.error("Error saving live event settings:", error);
        toast.error(tr("failedToSaveToCloud"));
        return;
      }
    }

    setIsCustomizeOpen(false, data);
    toast.success(tr("savedSuccessfully"));
  };
  return (
    <div className="w-full rounded-2xl sm:rounded-4xl">
      {/* Header Tabs */}
      <div className="flex justify-between items-center bg-[#d14e30] text:white px-2 sm:px-4 md:px-8 lg:px-14 py-2 sm:py-3 md:py-4 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`text-xs sm:text-sm md:text-base font-medium transition cursor-pointer whitespace-nowrap px-1 sm:px-2 ${
              activeTab === tab ? "border-b-2 border-white" : ""
            }`}
          >
            {tr(tab)}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="bg-org-light p-3 sm:p-4 md:p-6 overflow-y-auto max-h-[calc(80vh-120px)]">
        <AnimatePresence mode="wait">
          {activeTab === "entries" && (
            <motion.div
              key="entries"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              {/* Entries Textarea */}

              {/* Navigation Tabs */}
              <div className="px-2 sm:px-4 md:px-6 lg:px-10 mb-4 flex items-center">
                <div className="flex gap-2 overflow-x-auto scrollbar-hide flex-1 justify-between">
                  {[
                    { id: "entries", label: tr("entries") },
                    { id: "result", label: tr("result") },
                    { id: "resetwheel", label: tr("resetWheel") },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => {
                        if (tab.id === "resetwheel") {
                          setShowPopupOfResetWheel(true);
                        } else {
                          setEntriesActiveTab(tab.id);
                        }
                      }}
                      className={`p-2 sm:p-3 px-4 sm:px-6 md:px-8 border-b-2 whitespace-nowrap transition-colors text-sm sm:text-base md:text-lg font-semibold ${
                        entriesActiveTab === tab.id
                          ? "border-black text:black"
                          : "border-transparent text:black hover:text:black hover:border-black"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
              {entriesActiveTab === "entries" && (
                <div>
                  <div className="flex flex-col sm:flex-row justify-between gap-2 sm:gap-0 px-2 sm:px-8 md:px-20 lg:px-40">
                    <button
                      className="disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none border-2 border-org px-4 sm:px-6 md:px-8 py-2 bg-white text-sm sm:text-base md:text-lg rounded-xl"
                      onClick={() => {
                        const sortedNames = [...listOfNames].sort();
                        setListOfNames(sortedNames);
                      }}
                      disabled={listOfNames.every(
                        (val: string) => val === listOfNames[0],
                      )}
                    >
                      {tr("sortAZ")}
                    </button>
                    <button
                      disabled={listOfNames.every(
                        (val: string) => val === listOfNames[0],
                      )}
                      className="disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none border-2 border-org px-4 sm:px-6 md:px-8 py-2 bg-white text-sm sm:text-base md:text-lg rounded-xl"
                      onClick={() => {
                        const shuffledNames = [...listOfNames].sort(
                          () => Math.random() - 0.5,
                        );
                        setListOfNames(shuffledNames);
                      }}
                    >
                      {tr("shuffle")}
                    </button>
                  </div>
                  <EntriesTextareaWithCSV
                    listOfNames={listOfNames}
                    setListOfNames={setListOfNames}
                  />
                  <div className="mt-4 px-2 sm:px-0">
                    <span className="text-base sm:text-lg font-semibold">
                      {tr("replicateEntries")}
                    </span>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleReplicateEntries(e);
                      }}
                    >
                      <div className="flex gap-2 w-full mt-2">
                        <input
                          required
                          type="text"
                          name="name"
                          maxLength={30}
                          placeholder={tr("enterName")}
                          className="w-[60%] bg-white rounded-lg border border-[#D14E30] p-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[#D14E30]"
                        />
                        <input
                          required
                          type="number"
                          name="count"
                          min={Number(process.env.NEXT_PUBLIC_MIN_ENTRY || 3)}
                          // max={Number(process.env.NEXT_PUBLIC_MAX_ENTRY || 100)}
                          max={Number(localEntriesSettings?.maxEntries || 0) - Number(localEntriesSettings?.entries?.length || 0)}
                          placeholder="1"
                          className="w-[30%] bg-white rounded-lg border border-[#D14E30] p-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-[#D14E30]"
                        />
                        <button
                          type="submit"
                          className="text-lg sm:text-xl bg-[#D14E30] text-white font-bold hover:opacity-80 border border-[#D14E30] rounded-lg w-[40px] h-[40px] sm:w-[50px] sm:h-[50px]"
                        >
                          +
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
              {entriesActiveTab === "result" && (
                <div className="px-2 sm:px-4 md:px-8 lg:px-16">
                  <label className="text-base sm:text-lg font-semibold">
                    {tr("winnersResult")}
                  </label>

                  <textarea
                    rows={8}
                    className="w-full rounded-lg border border-org p-3 bg-white focus:outline-none focus:ring-2 focus:ring-org mt-4 text-sm sm:text-base"
                    placeholder="Noan"
                    value={Array.isArray(result) ? result.join("\n") : ""}
                    readOnly
                    disabled
                  ></textarea>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "mode" && (
            <motion.div
              key="mode"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <div>
                <ModeOption
                  maxEntries={localMaxEntries}
                  setMaxEntries={setLocalMaxEntries}
                  entriesToDisplay={localEntriesToDisplay}
                  setEntriesToDisplay={setLocalEntriesToDisplay}
                  wheelType={localWheelType}
                  setWheelType={setLocalWheelType}
                  updateAppearanceSettings={updateLocalAppearanceSettings}
                />
              </div>
            </motion.div>
          )}
          {activeTab === "duringSpin" && (
            <motion.div
              key="during-spin"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <div>
                <DuringSpinSettings
                  duringSpinSettings={localDuringSpinSettings}
                  updateDuringSpinSettings={updateLocalDuringSpinSettings}
                />
              </div>
            </motion.div>
          )}
          {activeTab === "afterSpin" && (
            <motion.div
              key="after-spin"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <div>
                <AfterSpinSettings
                  afterSpinSettings={localAfterSpinSettings}
                  updateAfterSpinSettings={updateLocalAfterSpinSettings}
                />
              </div>
            </motion.div>
          )}
          {activeTab === "appearance" && (
            <motion.div
              key="appearance"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
            >
              <div>
                <AppearanceSetting
                  appearanceSettings={localAppearanceSettings}
                  updateAppearanceSettings={updateLocalAppearanceSettings}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div
        className={`bg-[#d14e30] grid grid-cols-${isLiveEvent ? 1 : 2} items-center p-1`}
      >
        <button
          className=" text-white p-2 sm:p-3 w-full cursor-pointer text-sm sm:text-base md:text-lg hover:text-black disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none"
          onClick={() => {
            handleSave();
            // Only call saveAppearanceSettings if it's not a live event
            // (handleSave already handles live event saves)
            if (!isLiveEvent) {
              saveAppearanceSettings();
            }
          }}
          disabled={user}
        >
          {tr("save")}
        </button>
        {!isLiveEvent && (
          <>
            {isCloudSaving ? (
              <div className="text-center text-sm sm:text-base md:text-lg">
                {tr("loading")}
              </div>
            ) : (
              <button
                onClick={() => {
                  handleCloudSaving();
                }}
                className="text-white p-2 sm:p-3 w-full cursor-pointer text-sm sm:text-base md:text-lg border-l-2 border-white hover:text-black"
              >
                {tr("cloudSaving")}
              </button>
            )}
          </>
        )}
      </div>

      <Dialog
        open={showPopupOfResetWheel}
        onClose={() => {
          setShowPopupOfResetWheel(false);
        }}
        title=""
      >
        <div className="flex justify-center items-center flex-col gap-2">
          <span className="text-3xl sm:text-4xl md:text-5xl mb-3">⚠️</span>
          <p className="text-lg sm:text-xl md:text-2xl font-bold text-center px-2">
            {tr("confirmResetWheel")}
          </p>
          <span className="text-xs sm:text-sm text-gray-400 text-center px-2">
            {tr("resetWheelHint")}
          </span>

          <div className="flex flex-col sm:flex-row justify-center items-center gap-3 sm:gap-4 mt-3 w-full px-2">
            <button
              onClick={() => setShowPopupOfResetWheel(false)}
              className="cursor-pointer bg-white text-black px-8 sm:px-12 md:px-14 py-2 border-2 border-[#D14E30] rounded-xl text-sm sm:text-base w-full sm:w-auto"
            >
              {tr("cancel")}
            </button>
            <button
              onClick={() => {
                // Don't remove from localStorage if it's a live event
                if (!isLiveEvent) {
                  localStorage.removeItem("config");
                }
                toast.success(tr("resetSuccessfully"));
                setShowPopupOfResetWheel(false);
                setTimeout(() => {
                  window.location.reload();
                }, 1000);
              }}
              className="cursor-pointer bg-[#D14E30] text-white px-8 sm:px-12 md:px-14 py-2 rounded-xl text-sm sm:text-base w-full sm:w-auto"
            >
              {tr("reset")}
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

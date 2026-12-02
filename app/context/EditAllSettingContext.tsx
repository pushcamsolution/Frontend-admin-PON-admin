import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import {
  afterSpinSounds,
  duringSpinSounds,
  initialWheelData,
  participantsName,
} from "../common/data";
import { SpinSoundEffects, WinnerSoundEffects } from "../common/sounds";
import { ConfettiEffects } from "../common/confetti";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { apiService } from "../lib/apiService";
import { setLiveEventId } from "../store/authSlice";

const EditAllSettingContext: any = createContext(null);

// Type definitions for the settings objects
interface EntriesSettings {
  entries: string[];
  result: string[];
  maxEntries: number;
  entriesToDisplay: number;
}

interface DuringSpinSettings {
  spinTime: number;
  shuffleTime: number;
  speed: string;
  shuffleBeforeSpin: boolean;
  music: string;
  volume: number;
  isMuted: boolean;
}

interface AfterSpinSettings {
  music2: string;
  volume2: number;
  isMuted2: boolean;
  displayMessageAfterSpin: string;
  autoRemoveCheck: boolean;
  confetti: string;
}

interface AppearanceSettings {
  basicWheelArrowSelection: string;
  basicWheelPaletteSelect: number;
  customPaletteColors: Record<
    number | string,
    Array<{ fill: string | string[]; color: string }> | null
  >;
  premiumWheelSelect: string;
  threeDWheelSelect: string;
  appearanceActiveTab: string;
  wheelSize: string;
  logoSize: string;
  arrowPosition: string;
  selectedRim: string;
  selectedLogo: string;
  selectedArrow: string;
  selectedStand: string;
  hideWheelStand: boolean;
  hideWheelLogo: boolean;
  hideWheelRim: boolean;
  hideTitle: boolean;
  spinDirection: string;
  idleSpinEnabled: boolean;
  wheelType: string;
}

export const EditAllSettingProvider = ({ children, isLiveEvent = false, eventData, eventId }: any) => {
  // Get auth data from Redux

    const dispatch = useAppDispatch();


  const token = useAppSelector((state) => state.auth.token);
  const user = useAppSelector((state) => state.auth.loginResponse);

  // Set auth token in apiService when token changes
  useEffect(() => {
    if (token) {
      apiService.setAuthToken(token);
    } else {
      apiService.clearAuthToken();
    }
  }, [token]);

  // UI State (not saved to backend)
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);

  // Wheel Runtime State (not saved to backend)
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [shuffled, setShuffled] = useState(false);
  const [winnerIndex, setWinnerIndex] = useState(null);
  const [lastSpinData, setLastSpinData] = useState(null);
  const [isReplaying, setIsReplaying] = useState(false);
  const [wheelType, setWheelType] = useState("basic");
  const [isFullScreen, setIsFullScreen] = useState(false);

  const [scheduledAt, setScheduledAt] = useState<string | null>(null);

  // Audio refs (not saved to backend)
  const audioRef = useRef(null);
  const audioRef2 = useRef(null);

  // Backend IDs
  const [wheelDataid, setWheelDataid] = useState("");
  const [entriesDataid, setEntriesDataid] = useState("");

  // Organized Settings Objects
  // Use eventData if isLiveEvent is true, otherwise use initialWheelData or defaults
  const getInitialEntriesSettings = () => {
    if (isLiveEvent && eventData?.entriesSettings) {
      return eventData.entriesSettings;
    }
    return initialWheelData?.entriesSettings || {
      entries: [],
      result: [],
      maxEntries: Number(process.env.NEXT_PUBLIC_MAX_ENTRY || 100),
      entriesToDisplay: Number(process.env.NEXT_PUBLIC_MAX_ENTRY_TO_DISPLAY || 14),
    };
  };

  const getInitialDuringSpinSettings = () => {
    if (isLiveEvent && eventData?.duringSpinSettings) {
      return eventData.duringSpinSettings;
    }
    return initialWheelData?.duringSpinSettings || {
      spinTime: 5,
      shuffleTime: 5,
      speed: "medium",
      shuffleBeforeSpin: false,
      music: SpinSoundEffects[0].value,
      volume: 100,
      isMuted: true,
    };
  };

  const getInitialAfterSpinSettings = () => {
    if (isLiveEvent && eventData?.afterSpinSettings) {
      return eventData.afterSpinSettings;
    }
    return initialWheelData?.afterSpinSettings || {
      music2: WinnerSoundEffects[0].value,
      volume2: 100,
      isMuted2: true,
      displayMessageAfterSpin: "Congratulations!",
      autoRemoveCheck: false,
      confetti: ConfettiEffects[0].value,
    };
  };

  const getInitialAppearanceSettings = () => {
    if (isLiveEvent && eventData?.appearanceSettings) {
      return eventData.appearanceSettings;
    }
    return initialWheelData?.appearanceSettings || {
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
      potType:""
    };
  };

  const [entriesSettings, setEntriesSettings] = useState<EntriesSettings>(getInitialEntriesSettings());
  const [duringSpinSettings, setDuringSpinSettings] = useState<DuringSpinSettings>(getInitialDuringSpinSettings());
  const [afterSpinSettings, setAfterSpinSettings] = useState<AfterSpinSettings>(getInitialAfterSpinSettings());
  const [appearanceSettings, setAppearanceSettings] = useState<AppearanceSettings>(getInitialAppearanceSettings());

  // Generic update functions - optimized with key-value pairs
  const updateEntriesSettings = useCallback((updates: Partial<EntriesSettings> | string, value?: any) => {
    if (typeof updates === 'string') {
      // Key-value mode: updateEntriesSettings('entries', ['name1', 'name2'])
      setEntriesSettings((prev) => ({ ...prev, [updates]: value }));
    } else {
      // Object mode: updateEntriesSettings({ entries: [...], maxEntries: 100 })
      setEntriesSettings((prev) => ({ ...prev, ...updates }));
    }
  }, []);

  const updateDuringSpinSettings = useCallback((updates: Partial<DuringSpinSettings> | string, value?: any) => {
    if (typeof updates === 'string') {
      setDuringSpinSettings((prev) => ({ ...prev, [updates]: value }));
    } else {
      setDuringSpinSettings((prev) => ({ ...prev, ...updates }));
    }
  }, []);

  const updateAfterSpinSettings = useCallback((updates: Partial<AfterSpinSettings> | string, value?: any) => {
    if (typeof updates === 'string') {
      setAfterSpinSettings((prev) => ({ ...prev, [updates]: value }));
    } else {
      setAfterSpinSettings((prev) => ({ ...prev, ...updates }));
    }
  }, []);

  const updateAppearanceSettings = useCallback((updates: Partial<AppearanceSettings> | string, value?: any) => {
    if (typeof updates === 'string') {
      setAppearanceSettings((prev) => ({ ...prev, [updates]: value }));
    } else {
      setAppearanceSettings((prev) => ({ ...prev, ...updates }));
    }
  }, []);


  const createEntries = async () => {
    try {
      if (typeof window !== "undefined" && token) {
        const response = await apiService.post(`/entries/`, {
          members: [
            { name: "Noah" },
            { name: "Liam" },
            { name: "Olivia" },
            { name: "Henry" },
            { name: "Emma" },
            { name: "William" },
          ],
        });
        updateEntriesSettings({
          entries: (response.data?.data?.members || response.data?.members || []).map((item: any) => item.name) || participantsName
        });
      }
    } catch (error) { }
  };

  const getEntries = async () => {
    try {
      if (typeof window !== "undefined" && token && user?._id) {
        const response = await apiService.get(
          `/entries/?userId=${user._id}&page=1&limit=14`
        );
        let obj = response.data?.data?.items || response.data?.items;
        if (obj?.length > 0 && obj[0].members?.length > 0) {
          updateEntriesSettings({
            entries: obj[0].members.map((item: any) => item.name) || participantsName
          });
          setEntriesDataid(obj[0]._id);
        }
      }
    } catch (error) { }
  };

  // const getWheelData = async () => {
  //   try {
  //     if (typeof window !== "undefined" && token) {
  //       const response = await apiService.get(`/user-wheel-appearances`);
  //       let obj = response.data?.data?.results?.[0] || response.data?.results?.[0];

  //       setScheduledAt(obj?.scheduledAt || null);

  //       const results = response.data?.data?.results || response.data?.results;
  //       if (results?.length > 0) {
  //         // Update AfterSpinSettings
  //         const afterSpinUpdates: Partial<AfterSpinSettings> = {
  //           volume2: Number(obj.winnerVolume),
  //           displayMessageAfterSpin: obj.displayMessage,
  //           autoRemoveCheck: JSON.parse(obj.autoRemoveCheck),
  //         };

  //         if (obj?.winnerSongId?._id) {
  //           let sound = afterSpinSounds.find(
  //             (x) => x.id === obj.winnerSongId._id
  //           );
  //           if (sound) {
  //             const urlPath = sound.url.replace("https://www.potofnames.com", "");
  //             const matchingSound = WinnerSoundEffects.find(
  //               (s) => s.value === urlPath
  //             );
  //             afterSpinUpdates.music2 = matchingSound?.value || sound.url;
  //           }
  //         }
  //         setAfterSpinSettings((prev) => ({ ...prev, ...afterSpinUpdates }));

  //         // Update DuringSpinSettings
  //         const duringSpinUpdates: Partial<DuringSpinSettings> = {
  //           spinTime: Number(obj.spinTime),
  //           shuffleTime: Number(obj.shuffleTime),
  //           speed: obj.spinSpeed,
  //           shuffleBeforeSpin: JSON.parse(obj.shuffleBeforeSpin),
  //           volume: Number(obj.spinVolume),
  //         };

  //         if (obj?.spinMusicId?._id) {
  //           let sound = duringSpinSounds.find(
  //             (x) => x.id === obj.spinMusicId._id
  //           );
  //           if (sound) {
  //             const urlPath = sound.url.replace("https://www.potofnames.com", "");
  //             const matchingSound = SpinSoundEffects.find(
  //               (s) => s.value === urlPath
  //             );
  //             duringSpinUpdates.music = matchingSound?.value || sound.url;
  //           }
  //         }
  //         setDuringSpinSettings((prev) => ({ ...prev, ...duringSpinUpdates }));

  //         // Update EntriesSettings
  //         updateEntriesSettings({
  //           maxEntries: Number(obj.max),
  //           entriesToDisplay: Number(obj.entireDisplay),
  //         });

  //         console.log("obj._id", obj._id);

  //         setWheelDataid(obj._id);
  //       } else {
  //         setWheelDataid("");
  //       }
  //     }
  //   } catch (error) { }
  // };

const getWheelData = async () => {
  try {
    if (typeof window !== "undefined" && token) {
      const response = await apiService.get(`/user-wheel-appearances`);

      const results =
        response.data?.data?.results || response.data?.results || [];

      const obj = results[0];

      if (!obj?._id) {
        console.error("Wheel ID not found in API response:", obj);
        setWheelDataid("");
        setScheduledAt(null);
        return;
      }

      // Store wheel ID immediately
      const id = String(obj._id);
      setWheelDataid(id);


      // Save scheduled wheel time
      setScheduledAt(obj.scheduledAt || null);

      // Update EntriesSettings
      const apiEntries = obj?.wheelSettings?.entriesSettings;

      if (apiEntries) {
        updateEntriesSettings({
          entries: apiEntries.entries || [],
          result: apiEntries.result || [],
          maxEntries: apiEntries.maxEntries ?? 100,
          entriesToDisplay: apiEntries.entriesToDisplay ?? 14,
        });
      }

      dispatch(setLiveEventId(id));

      // Update AfterSpinSettings
      const afterSpinUpdates: Partial<AfterSpinSettings> = {
        volume2: Number(obj.winnerVolume),
        displayMessageAfterSpin: obj.displayMessage,
        autoRemoveCheck: obj.autoRemoveCheck
          ? JSON.parse(obj.autoRemoveCheck)
          : false,
      };

      if (obj?.winnerSongId?._id) {
        const sound = afterSpinSounds.find(
          (x) => x.id === obj.winnerSongId._id
        );

        if (sound) {
          const urlPath = sound.url.replace(
            "https://www.potofnames.com",
            ""
          );

          const matchingSound = WinnerSoundEffects.find(
            (s) => s.value === urlPath
          );

          afterSpinUpdates.music2 = matchingSound?.value || sound.url;
        }
      }

      setAfterSpinSettings((prev) => ({
        ...prev,
        ...afterSpinUpdates,
      }));

      // Update DuringSpinSettings
      const duringSpinUpdates: Partial<DuringSpinSettings> = {
        spinTime: Number(obj.spinTime),
        shuffleTime: Number(obj.shuffleTime),
        speed: obj.spinSpeed,
        shuffleBeforeSpin: obj.shuffleBeforeSpin
          ? JSON.parse(obj.shuffleBeforeSpin)
          : false,
        volume: Number(obj.spinVolume),
      };

      if (obj?.spinMusicId?._id) {
        const sound = duringSpinSounds.find(
          (x) => x.id === obj.spinMusicId._id
        );

        if (sound) {
          const urlPath = sound.url.replace(
            "https://www.potofnames.com",
            ""
          );

          const matchingSound = SpinSoundEffects.find(
            (s) => s.value === urlPath
          );

          duringSpinUpdates.music = matchingSound?.value || sound.url;
        }
      }

      setDuringSpinSettings((prev) => ({
        ...prev,
        ...duringSpinUpdates,
      }));

      // Update EntriesSettings limits
      updateEntriesSettings({
        maxEntries: Number(obj.max ?? apiEntries?.maxEntries ?? 100),
        entriesToDisplay: Number(
          obj.entireDisplay ?? apiEntries?.entriesToDisplay ?? 14
        ),
      });
    }
  } catch (error) {
    console.error("Error fetching wheel data:", error);
  }
};

  useEffect(() => {
    // Only fetch from API if not a live event
    if (user && !isLiveEvent) {
      getWheelData();
      // getEntries();
    }
  }, [user, isLiveEvent]);


  const getWinner = useCallback(async () => {
  try {
    if (!wheelDataid) {
      console.error("Wheel ID is not available");
      return null;
    }

    const response = await apiService.get(
      `/wheels/${wheelDataid}/winner`
    );

    const winnerData = response?.data || response?.data?.data;

    if (
      !winnerData?.winnerName ||
      typeof winnerData.winnerIndex !== "number"
    ) {
      console.error("Invalid winner data:", winnerData);
      return null;
    }

    console.log("Selected Random Winner:", winnerData);

    return {
      wheelId: winnerData.wheelId,
      winnerName: winnerData.winnerName,
      winnerIndex: winnerData.winnerIndex,
      totalEntries: winnerData.totalEntries,
    };
  } catch (error) {
    console.error("Error fetching random winner:", error);
    return null;
  }
}, [wheelDataid]);
  

  // Function to save wheel settings for live events
  // Accepts optional parameters to use local state instead of context state
  const saveLiveEventWheelSettings = useCallback(async (overrideSettings?: {
    entriesSettings?: EntriesSettings;
    duringSpinSettings?: DuringSpinSettings;
    afterSpinSettings?: AfterSpinSettings;
    appearanceSettings?: AppearanceSettings;
  }) => {
    if (!isLiveEvent || !eventId) {
      return; // Only for live events with eventId
    }

    try {
      if (typeof window !== "undefined" && token) {
        const wheelSettings = {
          entriesSettings: overrideSettings?.entriesSettings ?? entriesSettings,
          duringSpinSettings: overrideSettings?.duringSpinSettings ?? duringSpinSettings,
          afterSpinSettings: overrideSettings?.afterSpinSettings ?? afterSpinSettings,
          appearanceSettings: overrideSettings?.appearanceSettings ?? appearanceSettings,
        };

        await apiService.put(`/live-rooms/${eventId}/wheel-settings`, {
          wheelSettings,
        });
      }
    } catch (error) {
      console.error("Error saving live event wheel settings:", error);
      throw error; // Re-throw to handle in calling component
    }
  }, [isLiveEvent, eventId, entriesSettings, duringSpinSettings, afterSpinSettings, appearanceSettings, token]);

  // Functions to save settings to backend (organized by tab)
  // For live events, save to live event API; otherwise save to regular API
  const saveEntriesSettings = useCallback(async () => {
    if (isLiveEvent) {
      await saveLiveEventWheelSettings();
      return;
    }
    try {
      if (typeof window !== "undefined" && user && token) {
        // Save entries
        if (entriesSettings.entries.length > 0) {
          const entriesPayload = {
            members: entriesSettings.entries.map((name) => ({ name })),
          };

          if (entriesDataid) {
            await apiService.put(`/entries/${entriesDataid}`, entriesPayload);
          } else {
            const response = await apiService.post(`/entries/`, entriesPayload);
            setEntriesDataid(response.data?.data?._id || response.data?._id);
          }
        }
      }
    } catch (error) {
      console.error("Error saving entries settings:", error);
    }
  }, [entriesSettings, entriesDataid, user, token, isLiveEvent, saveLiveEventWheelSettings]);

  const saveDuringSpinSettings = useCallback(async () => {
    if (isLiveEvent) {
      await saveLiveEventWheelSettings();
      return;
    }
    try {
      if (typeof window !== "undefined" && user && token) {
        // Find the sound ID from duringSpinSounds
        const soundUrl = duringSpinSettings.music.startsWith("/")
          ? `https://www.potofnames.com${duringSpinSettings.music}`
          : duringSpinSettings.music;
        const sound = duringSpinSounds.find((s) => s.url === soundUrl);

        const payload = {
          spinTime: duringSpinSettings.spinTime,
          shuffleTime: duringSpinSettings.shuffleTime,
          spinSpeed: duringSpinSettings.speed,
          shuffleBeforeSpin: JSON.stringify(duringSpinSettings.shuffleBeforeSpin),
          spinMusicId: sound?.id || null,
          spinVolume: duringSpinSettings.volume,
        };

        if (wheelDataid) {
          await apiService.put(`/user-wheel-appearances/${wheelDataid}`, payload);
        } else {
          const response = await apiService.post(`/user-wheel-appearances`, payload);
          setWheelDataid(response.data?.data?._id || response.data?._id);
        }
      }
    } catch (error) {
      console.error("Error saving during spin settings:", error);
    }
  }, [duringSpinSettings, wheelDataid, user, token, isLiveEvent, saveLiveEventWheelSettings]);

  const saveAfterSpinSettings = useCallback(async () => {
    if (isLiveEvent) {
      await saveLiveEventWheelSettings();
      return;
    }
    try {
      if (typeof window !== "undefined" && user && token) {
        // Find the sound ID from afterSpinSounds
        const soundUrl = afterSpinSettings.music2.startsWith("/")
          ? `https://www.potofnames.com${afterSpinSettings.music2}`
          : afterSpinSettings.music2;
        const sound = afterSpinSounds.find((s) => s.url === soundUrl);

        const payload = {
          winnerVolume: afterSpinSettings.volume2,
          displayMessage: afterSpinSettings.displayMessageAfterSpin,
          autoRemoveCheck: JSON.stringify(afterSpinSettings.autoRemoveCheck),
          winnerSongId: sound?.id || null,
        };

        if (wheelDataid) {
          await apiService.put(`/user-wheel-appearances/${wheelDataid}`, payload);
        } else {
          const response = await apiService.post(`/user-wheel-appearances`, payload);
          setWheelDataid(response.data?.data?._id || response.data?._id);
        }
      }
    } catch (error) {
      console.error("Error saving after spin settings:", error);
    }
  }, [afterSpinSettings, wheelDataid, user, token, isLiveEvent, saveLiveEventWheelSettings]);

  const saveAppearanceSettings = useCallback(async () => {
    if (isLiveEvent) {
      await saveLiveEventWheelSettings();
      return;
    }
    try {
      if (typeof window !== "undefined" && user && token) {
        const payload = {
          // Map appearance settings to backend format
          // Add your backend field mappings here
          ...appearanceSettings,
        };

        if (wheelDataid) {
          await apiService.put(`/user-wheel-appearances/${wheelDataid}`, payload);
        } else {
          const response = await apiService.post(`/user-wheel-appearances`, payload);
          setWheelDataid(response.data?.data?._id || response.data?._id);
        }
      }
    } catch (error) {
      console.error("Error saving appearance settings:", error);
    }
  }, [appearanceSettings, wheelDataid, user, token, isLiveEvent, saveLiveEventWheelSettings]);

  return (
    <EditAllSettingContext.Provider
      value={{
        // Organized Settings Objects
        entriesSettings,
        setEntriesSettings,
        updateEntriesSettings,
        duringSpinSettings,
        setDuringSpinSettings,
        updateDuringSpinSettings,
        afterSpinSettings,
        setAfterSpinSettings,
        updateAfterSpinSettings,
        appearanceSettings,
        setAppearanceSettings,
        updateAppearanceSettings,

        // Save functions
        saveEntriesSettings,
        saveDuringSpinSettings,
        saveAfterSpinSettings,
        saveAppearanceSettings,

        // UI State
        isCustomizeOpen,
        setIsCustomizeOpen,

        // Wheel Runtime State
        spinning,
        setSpinning,
        rotation,
        setRotation,
        shuffled,
        setShuffled,
        winnerIndex,
        setWinnerIndex,
        lastSpinData,
        setLastSpinData,
        isReplaying,
        setIsReplaying,
        isFullScreen,
        setIsFullScreen,

        // Audio refs
        audioRef,
        audioRef2,

        // Backend IDs
        wheelDataid,
        setWheelDataid,
        entriesDataid,
        getWinner,

        // Live event flag
        isLiveEvent,
        scheduledAt,
        saveLiveEventWheelSettings
      }}
    >
      {children}
    </EditAllSettingContext.Provider>
  );
};

export const useEditAllSetting: any = () => useContext(EditAllSettingContext);

import React, {
  useRef,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { colors, wheelSizes } from "../common/data";
import { getPremiumWheelColors } from "../common/premiumWheelColors";
import { getBasicWheelColors } from "../common/basicWheelColors";
import { getSegmentWheelColors } from "../common/segmentWheelColors";
import Image from "next/image";
import ControlBar from "./ControlBar";
import Dialog from "./Dialog";
import CountdownRing from "./ShuffleCircle";
import Confetti from "./Confetti";
import { ThreeDWheelBackground } from "./ThreeDWheelBackground";
import { ThreeDWheelStand } from "./ThreeDWheelStand";
import { ThreeDWheelArrow } from "./ThreeDWheelArrow";
import { useEditAllSetting } from "../context/EditAllSettingContext";
import { FaRedo } from "react-icons/fa";
import { IoClose } from "react-icons/io5";
import { useTranslations } from "next-intl";
import Lottie from "lottie-react";
import { getPotDetail } from "../common/potList";

export const capitalize = (str: string) =>
  str?.charAt(0)?.toUpperCase() + str?.slice(1);

// Helper function to get which participant is at a given visible segment index
// when using sliding window (shouldSliceEntries = true)
const getParticipantAtVisibleSegment = (
  visibleSegmentIndex: number,
  currentRotation: number,
  arrowPosition: string,
  entriesToDisplay: number,
  participantsLength: number,
): number => {
  // Calculate adjusted rotation
  let adjustedRotation = currentRotation;
  if (arrowPosition === "6") {
    adjustedRotation += 90;
  } else if (arrowPosition === "9") {
    adjustedRotation += 180;
  } else if (arrowPosition === "12") {
    adjustedRotation += 270;
  }

  const normalizedRotation = ((adjustedRotation % 360) + 360) % 360;
  const sliceAngleDegrees = 360 / entriesToDisplay;

  // Calculate how many segment boundaries we've crossed
  // Each boundary crossing shifts the window by 1 participant
  const boundariesCrossed = Math.floor(normalizedRotation / sliceAngleDegrees);

  // The starting participant index shifts as we cross boundaries
  // Each boundary crossing shifts by 1 participant
  const startOffset = boundariesCrossed % participantsLength;

  // Map visible segment index to participant index
  // The arrow points at approximately the middle segment
  // Visible segment 0 should map to participant (startOffset - middleOffset)
  const pointerSegment = Math.floor(entriesToDisplay / 2);
  const relativePosition =
    (visibleSegmentIndex - pointerSegment + entriesToDisplay) %
    entriesToDisplay;

  return (
    (startOffset + relativePosition + participantsLength) % participantsLength
  );
};

// Helper function to calculate the segment index at the pointer position
export const getIndexAtPointer = (
  currentRotation: number,
  arrowPosition: string,
  shouldSliceEntries: boolean,
  entriesToDisplay: number,
  numSectors: number,
  participantsLength: number,
): number => {
  let adjustedRotation = currentRotation;
  if (arrowPosition === "6") {
    adjustedRotation += 90;
  } else if (arrowPosition === "9") {
    adjustedRotation += 180;
  } else if (arrowPosition === "12") {
    adjustedRotation += 270;
  }

  const normalizedRotation = ((adjustedRotation % 360) + 360) % 360;
  const sliceAngleDegrees =
    360 / (shouldSliceEntries ? entriesToDisplay : numSectors);
  const segmentIndex = Math.floor(normalizedRotation / sliceAngleDegrees);

  if (shouldSliceEntries) {
    // Calculate which visible segment the arrow is pointing at
    const visibleSegmentIndex = segmentIndex % entriesToDisplay;
    // Map that visible segment to the actual participant index
    return getParticipantAtVisibleSegment(
      visibleSegmentIndex,
      currentRotation,
      arrowPosition,
      entriesToDisplay,
      participantsLength,
    );
  }

  return segmentIndex;
};

// Helper functions - pure functions moved outside component for better performance
const validateColor = (color: any): string => {
  if (!color) return "#000000";
  const colorStr = String(color).trim();
  // If it's just '#' or empty, return default
  if (!colorStr || colorStr === "#" || colorStr.length <= 1) return "#000000";
  // If it doesn't start with #, add it
  const hexColor = colorStr.startsWith("#") ? colorStr : `#${colorStr}`;
  // Basic validation - should be # followed by 3 or 6 hex digits
  if (!/^#[0-9A-Fa-f]{3}$|^#[0-9A-Fa-f]{6}$/.test(hexColor)) {
    return "#000000";
  }
  return hexColor;
};

const darkenColor = (color: string, amount: number): string => {
  let r = parseInt(color?.slice(1, 3), 16);
  let g = parseInt(color?.slice(3, 5), 16);
  let b = parseInt(color?.slice(5, 7), 16);

  r = Math.max(0, r - amount);
  g = Math.max(0, g - amount);
  b = Math.max(0, b - amount);

  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
};

// Helper to detect iOS devices (iPhone, iPad, iPod)
const isIOS = (): boolean => {
  if (typeof window === "undefined" || typeof navigator === "undefined")
    return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
};

export const Wheels = () => {
  const {
    spinning,
    setSpinning,
    rotation,
    setRotation,
    shuffled,
    setShuffled,
    winnerIndex,
    setWinnerIndex,
    duringSpinSettings,
    afterSpinSettings,
    appearanceSettings,
    updateAppearanceSettings,
    entriesSettings,
    updateEntriesSettings,
    lastSpinData,
    setLastSpinData,
    isReplaying,
    setIsReplaying,
    isFullScreen,
    setIsFullScreen,
    scheduledAt,
    getWinner,
  } = useEditAllSetting();

  const participants = entriesSettings.entries;
  const [showPopup, setShowPopup] = useState(false);
  const [popupWinner, setPopupWinner] = useState<string | null>(null);
  const t = useTranslations();
  const audioRef = useRef<any>(null);
  const audioRef2: any = useRef(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const numSectors = participants.length;

  const dataref = useRef<any>(null);
  const wheelContainerRef = useRef<HTMLDivElement>(null);
  const [clickonSpin, setClickonSpin] = useState(false);
  const [originalParticipants, setOriginalParticipants] = useState<any[]>([]);
  const brushedMetalImageRef = useRef<HTMLImageElement | null>(null);
  const [metalImageLoaded, setMetalImageLoaded] = useState(false);
  const [coinAnimationData, setCoinAnimationData] = useState<any>(null);
  // Use ref to track rotation during animation to avoid re-renders
  const rotationRef = useRef<number>(rotation);
  // Cache for base wheel canvas (without rotation) and last segment index
  const baseWheelCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastSegmentIndexRef = useRef<number>(-1);
  const lastCycleCountRef = useRef<number>(-1);
  const needsBaseRedrawRef = useRef<boolean>(true);
  const isShuffle = useRef<boolean>(false);
  // Track the current visible participants array (sliding window)
  const visibleParticipantsRef = useRef<any[]>([]);
  // Track previous rotation for direction detection
  const previousRotationForWindowRef = useRef<number>(rotation);
  // Track sliding window indices for circular buffer approach
  const dstIndexRef = useRef<number>(0); // index in visibleParticipantsRef to overwrite
  const srcIndexRef = useRef<number>(0); // next index in participants[] to take from
  const indicesInitializedRef = useRef<boolean>(false); // track if indices have been initialized
  const isSlidingWindowRef = useRef<boolean>(false);

  const autoSpinTriggeredRef = useRef(false);
  const scheduledWinnerRef = useRef<any>(null);
  const scheduledSpinRef = useRef(false);
  const autoSpinRequestStartedRef = useRef(false);

  // Memoize removeWinner callback
  const removeWinner = useCallback(() => {
    updateEntriesSettings(
      "entries",
      participants.filter((x: any, index: any) => index !== winnerIndex),
    );
    setShowPopup(false);
  }, [updateEntriesSettings, participants, winnerIndex]);

  // Load brushed metal image or pot image based on wheel type
  useEffect(() => {
    if (typeof window !== "undefined") {
      const img = new window.Image();

      const imagePath =
        appearanceSettings?.wheelType === "premium" ||
        appearanceSettings?.spinDirection === "counterclockwise" ||
        (appearanceSettings?.wheelType === "pot" &&
          appearanceSettings.arrowPosition !== "3")
          ? "/brushed-metal.png"
          : "/pot/pot.png";
      img.src = imagePath;
      img.onload = () => {
        brushedMetalImageRef.current = img;
        setMetalImageLoaded(true); // Trigger redraw when image loads
      };
      img.onerror = () => {
        console.warn(`Failed to load image: ${imagePath}`);
      };
    }
  }, [
    appearanceSettings?.wheelType,
    appearanceSettings.arrowPosition,
    appearanceSettings?.spinDirection,
  ]);

  // Load coin animation data for pot mode
  useEffect(() => {
    if (
      appearanceSettings?.wheelType === "pot" &&
      typeof window !== "undefined"
    ) {
      fetch("/pot/coins.json")
        .then((res) => res.json())
        .then((data) => {
          setCoinAnimationData(data);
        })
        .catch((err) => {
          console.warn("Failed to load coin animation:", err);
          setCoinAnimationData(null);
        });
    } else {
      setCoinAnimationData(null);
    }
  }, [appearanceSettings?.wheelType]);

  // Memoize wheel data computations
  const wheelData = useMemo(() => {
    const isPremiumWheel =
      appearanceSettings.appearanceActiveTab === "premiumWheel" &&
      appearanceSettings.premiumWheelSelect &&
      appearanceSettings.premiumWheelSelect !== "";
    const isThreeDWheel =
      appearanceSettings.appearanceActiveTab === "3D Wheel" &&
      appearanceSettings.threeDWheelSelect &&
      appearanceSettings.threeDWheelSelect !== "";

    const originalPremiumWheelData = isPremiumWheel
      ? getPremiumWheelColors(appearanceSettings.premiumWheelSelect)
      : null;

    const premiumWheelData =
      isPremiumWheel && originalPremiumWheelData
        ? (() => {
            const customSegments =
              appearanceSettings?.customPaletteColors?.[
                appearanceSettings.premiumWheelSelect
              ];
            const originalSegments = originalPremiumWheelData.segments;

            if (customSegments && customSegments.length >= 6) {
              return {
                ...originalPremiumWheelData,
                segments: customSegments,
              };
            } else {
              const expandedSegments = Array.from(
                { length: 6 },
                (_, i) => originalSegments[i % originalSegments.length],
              );
              return {
                ...originalPremiumWheelData,
                segments: expandedSegments,
              };
            }
          })()
        : null;

    const threeDWheelData = isThreeDWheel
      ? getSegmentWheelColors(appearanceSettings.threeDWheelSelect)
      : null;

    const basicWheelData =
      appearanceSettings.appearanceActiveTab === "basicWheel"
        ? getBasicWheelColors(
            appearanceSettings.basicWheelPaletteSelect,
            appearanceSettings?.customPaletteColors?.[
              appearanceSettings?.basicWheelPaletteSelect
            ],
          )
        : null;

    return {
      isPremiumWheel,
      isThreeDWheel,
      premiumWheelData,
      threeDWheelData,
      basicWheelData,
    };
  }, [
    appearanceSettings.appearanceActiveTab,
    appearanceSettings.premiumWheelSelect,
    appearanceSettings.threeDWheelSelect,
    appearanceSettings?.customPaletteColors,
    appearanceSettings.basicWheelPaletteSelect,
  ]);

  // Function to draw/append a single segment on the wheel
  const appendSegment = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      segmentIndex: number,
      startAngle: number,
      endAngle: number,
      radius: number,
      displaySize: number,
      participantName: string,
      participantIndex: number,
      wheelData: {
        isPremiumWheel: boolean;
        isThreeDWheel: boolean;
        premiumWheelData: any;
        threeDWheelData: any;
        basicWheelData: any;
      },
      appearanceActiveTab: string,
    ) => {
      // Draw the segment path
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, startAngle, endAngle);
      ctx.closePath();

      // Apply fill style based on wheel type
      if (wheelData.isPremiumWheel && wheelData.premiumWheelData) {
        // Use premium wheel styling with gradients
        const segmentIdx =
          segmentIndex % wheelData.premiumWheelData.segments.length;
        const segment = wheelData.premiumWheelData.segments[segmentIdx];

        if (Array.isArray(segment.fill) && segment.fill.length > 1) {
          // Create gradient with validated colors
          const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
          gradient.addColorStop(0, validateColor(segment.fill[0]));
          gradient.addColorStop(1, validateColor(segment.fill[1]));
          ctx.fillStyle = gradient;
        } else {
          // Single color
          const fillColor = Array.isArray(segment.fill)
            ? segment.fill[0]
            : segment.fill;
          ctx.fillStyle = validateColor(fillColor);
        }
      } else if (wheelData.isThreeDWheel && wheelData.threeDWheelData) {
        // Use 3D wheel styling with gradients
        const segmentIdx =
          segmentIndex % wheelData.threeDWheelData.segments.length;
        const segment = wheelData.threeDWheelData.segments[segmentIdx];

        if (Array.isArray(segment.fill) && segment.fill.length > 1) {
          // Create gradient with validated colors
          const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
          gradient.addColorStop(0, validateColor(segment.fill[0]));
          gradient.addColorStop(1, validateColor(segment.fill[1]));
          ctx.fillStyle = gradient;
        } else {
          // Single color
          const fillColor = Array.isArray(segment.fill)
            ? segment.fill[0]
            : segment.fill;
          ctx.fillStyle = validateColor(fillColor);
        }
      } else if (
        appearanceActiveTab === "basicWheel" &&
        wheelData.basicWheelData
      ) {
        // Use basic wheel styling with selected palette
        const segmentIdx = segmentIndex % wheelData.basicWheelData.length;
        const segment = wheelData.basicWheelData[segmentIdx];
        ctx.fillStyle = segment.fill;
      } else {
        // Fallback to old basic wheel styling
        const color = darkenColor(colors[segmentIndex % colors.length], 30);
        ctx.fillStyle = color;
      }

      ctx.fill();

      // Draw the name in the sector
      ctx.save();
      ctx.rotate((startAngle + endAngle) / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Set text color based on wheel type
      if (wheelData.isPremiumWheel && wheelData.premiumWheelData) {
        const segmentIdx =
          segmentIndex % wheelData.premiumWheelData.segments.length;
        const segment = wheelData.premiumWheelData.segments[segmentIdx];
        ctx.fillStyle = segment.color;
      } else if (wheelData.isThreeDWheel && wheelData.threeDWheelData) {
        const segmentIdx =
          segmentIndex % wheelData.threeDWheelData.segments.length;
        const segment = wheelData.threeDWheelData.segments[segmentIdx];
        ctx.fillStyle = segment.color;
      } else if (
        appearanceActiveTab === "basicWheel" &&
        wheelData.basicWheelData
      ) {
        const segmentIdx = segmentIndex % wheelData.basicWheelData.length;
        const segment = wheelData.basicWheelData[segmentIdx];
        ctx.fillStyle = segment.color;
      } else {
        ctx.fillStyle = "white";
      }

      // Calculate proportional font size (3.2% of wheel size, matching 16px for 500px normal size)
      const fontSize = displaySize * 0.032;
      ctx.font = `${fontSize}px Arial`;
      if (appearanceActiveTab !== "basicWheel") {
        ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
        // Calculate proportional shadow properties
        ctx.shadowOffsetX = displaySize * 0.002; // 0.2% of size, matching 1px for 500px
        ctx.shadowOffsetY = displaySize * 0.002;
        ctx.shadowBlur = displaySize * 0.006; // 0.6% of size, matching 3px for 500px
      } else {
        ctx.shadowColor = "transparent";
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        ctx.shadowBlur = 0;
      }

      ctx.fillText(`${participantName}` || "", radius * 0.7, 0);
      ctx.restore();
    },
    [],
  );

  // Function to draw base wheel (without rotation) to cached canvas
  const drawBaseWheel = useCallback(
    (
      baseCtx: CanvasRenderingContext2D,
      cycleCount: number,
      shouldSliceEntries: boolean,
      entriesToDisplay: number,
      numSectors: number,
      participantsToDisplay: any[],
      newArray: any[],
      sliceAngle: number,
      radius: number,
      displaySize: number,
      wheelData: any,
      appearanceActiveTab: string,
      currentRotation: number,
      arrowPosition: string,
      spinDirection: string,
    ) => {
      // Clear and setup base canvas (context is already scaled)
      baseCtx.clearRect(0, 0, displaySize, displaySize);
      baseCtx.save();
      baseCtx.translate(radius, radius);
      // No rotation for base canvas

      const {
        isPremiumWheel,
        isThreeDWheel,
        premiumWheelData,
        threeDWheelData,
        basicWheelData,
      } = wheelData;

      // Apply sliding window logic when shouldSliceEntries is true
      if (
        shouldSliceEntries &&
        participants.length > Number(entriesToDisplay)
      ) {
        // Initialize visible participants array if not already set or wrong size
        // But preserve dstIndexRef and srcIndexRef if they're already initialized

        // Only initialize refs if they haven't been initialized yet
        // This prevents reinitialization during normal operation
        if (!indicesInitializedRef.current) {
          console.log("initializing");
          // updated = arr.slice(0, a) - current visible window
          visibleParticipantsRef.current = participants.slice(
            0,
            Number(entriesToDisplay),
          );
          // dst = 0 - index in updated[] to overwrite
          dstIndexRef.current = 0;
          // src = a - next index in arr[] to take from
          srcIndexRef.current = 0;
          indicesInitializedRef.current = true;
          isSlidingWindowRef.current = false;
        } else {
          if (
            !isSlidingWindowRef.current &&
            dstIndexRef.current >= Math.floor(Number(entriesToDisplay) / 2) + 1
          ) {
            isSlidingWindowRef.current = true;
            dstIndexRef.current = 0;
            srcIndexRef.current = Number(entriesToDisplay);
          }
          // Update sliding window using circular buffer approach (exactly as per pattern)
          // updated[dst] = arr[src % arr.length] - bring next item in (wrap with %)
          if (isSlidingWindowRef.current) {
            visibleParticipantsRef.current[dstIndexRef.current] =
              participants[srcIndexRef.current % participants.length];
          }
          // dst = (dst + 1) % a - move replacement index
          dstIndexRef.current =
            (dstIndexRef.current + 1) % Number(entriesToDisplay);
          // src = (src + 1) % arr.length - move source index (wrap around)
          srcIndexRef.current = (srcIndexRef.current + 1) % participants.length;
        }
      }
      // Draw sectors using the appendSegment function
      const sectorsToDraw = shouldSliceEntries
        ? Number(entriesToDisplay)
        : numSectors;
      // Use the updated visible participants array if using sliding window
      let displayArray =
        shouldSliceEntries && participants.length > Number(entriesToDisplay)
          ? visibleParticipantsRef.current
          : participantsToDisplay;

      // Implement direction-based loop logic
      let i = 0;
      const isClockWise =
        spinDirection === "clockwise" || spinDirection === "cw";

      // Reverse the display array to show participants in descending order (like t10, t9, t8...)
      const reversedDisplayArray = isClockWise
        ? [...displayArray].reverse()
        : [...displayArray];
      if (isClockWise) {
        i = sectorsToDraw - 1;
      }

      for (
        i;
        isClockWise ? i >= 0 : i < sectorsToDraw;
        isClockWise ? i-- : i++
      ) {
        const startAngle = i * sliceAngle;
        const endAngle = (i + 1) * sliceAngle;

        // Calculate which participant to show in this visible segment
        // Use reversed array index to show descending order
        let participantIndex = i;
        let participantName = reversedDisplayArray[i];
        // if (shouldSliceEntries && participants.length > entriesToDisplay) {
        //   // Find the index of this participant in the full participants array
        //   participantIndex = participants.indexOf(participantName);
        //   // If not found (shouldn't happen), fallback to i
        //   if (participantIndex === -1) {
        //     participantIndex = i;
        //   }
        // }

        // Use the appendSegment function to draw the segment
        appendSegment(
          baseCtx,
          i,
          startAngle,
          endAngle,
          radius,
          displaySize,
          participantName,
          participantIndex,
          {
            isPremiumWheel,
            isThreeDWheel,
            premiumWheelData,
            threeDWheelData,
            basicWheelData,
          },
          appearanceSettings.appearanceActiveTab,
        );
      }

      baseCtx.restore();
    },
    [appendSegment, participants],
  );
  // Memoize drawWheel function to prevent recreation on every render
  // Accept optional rotation parameter to use ref value during animation
  const drawWheel = useCallback(
    (overrideRotation?: number) => {
      const canvas = canvasRef.current!;
      if (!canvas) return;

      // Use override rotation if provided (for animation), otherwise use state
      const currentRotation =
        overrideRotation !== undefined ? overrideRotation : rotationRef.current;

      // Get original display size
      const displaySize =
        wheelSizes[appearanceSettings.wheelSize as keyof typeof wheelSizes] ||
        wheelSizes.normal;

      // Handle high DPI displays for crisp rendering
      const dpr = window.devicePixelRatio || 1;

      // Set actual canvas size based on device pixel ratio for crisp rendering
      const actualSize = displaySize * dpr;
      canvas.width = actualSize;
      canvas.height = actualSize;
      canvas.style.width = displaySize + "px";
      canvas.style.height = displaySize + "px";

      const ctx = canvas.getContext("2d", {
        alpha: false,
        desynchronized: false,
        willReadFrequently: false,
      })!;

      // Scale context to match the internal canvas size
      ctx.scale(dpr, dpr);
      // console.log(visibleParticipantsRef?.current, "visibleParticipantsRef")
      const radius = displaySize / 2;
      // const shouldSliceEntries =
      //   Number(entriesSettings.entriesToDisplay) < participants.length;

      const shouldSliceEntries =
        !scheduledSpinRef.current &&
        Number(entriesSettings.entriesToDisplay) < participants.length;
      // Use the sliding window array if available, otherwise use initial slice
      let participantsToDisplay: any[];
      if (
        shouldSliceEntries &&
        participants.length > Number(entriesSettings.entriesToDisplay)
      ) {
        // Use the sliding window array
        if (
          visibleParticipantsRef.current.length ===
          Number(entriesSettings.entriesToDisplay)
        ) {
          participantsToDisplay = visibleParticipantsRef.current;
        } else {
          // Initialize if not set
          participantsToDisplay = participants.slice(
            0,
            Number(entriesSettings.entriesToDisplay),
          );
          visibleParticipantsRef.current = participantsToDisplay;
        }
      } else {
        participantsToDisplay = participants;
      }
      // When sliced, we divide the wheel into entriesToDisplay segments
      const sliceAngle =
        (2 * Math.PI) /
        (shouldSliceEntries
          ? Number(entriesSettings.entriesToDisplay)
          : numSectors);

      // Calculate cycle number for each position
      let cycleCount = 0;
      if (
        shouldSliceEntries &&
        participants.length > Number(entriesSettings.entriesToDisplay)
      ) {
        let adjustedRotation = currentRotation;
        if (appearanceSettings.arrowPosition === "6") {
          adjustedRotation += 90;
        } else if (appearanceSettings.arrowPosition === "9") {
          adjustedRotation += 180;
        } else if (appearanceSettings.arrowPosition === "12") {
          adjustedRotation += 270;
        }

        const rotationPerCycle = 360 / entriesSettings.entriesToDisplay;
        cycleCount = Math.floor(Math.abs(adjustedRotation) / rotationPerCycle);
        if (cycleCount >= participants.length) {
          cycleCount = cycleCount % participants.length;
        }
      }

      // Get current segment index
      // When shouldSliceEntries is true, we need to track the visible segment index (0 to entriesToDisplay-1)
      // When shouldSliceEntries is false, we track the actual participant segment index
      let currentSegmentIndex: number;
      if (shouldSliceEntries) {
        // Calculate which visible segment the arrow is pointing at
        let adjustedRotation = currentRotation;
        if (appearanceSettings.arrowPosition === "6") {
          adjustedRotation += 90;
        } else if (appearanceSettings.arrowPosition === "9") {
          adjustedRotation += 180;
        } else if (appearanceSettings.arrowPosition === "12") {
          adjustedRotation += 270;
        }
        const normalizedRotation = ((adjustedRotation % 360) + 360) % 360;
        const sliceAngleDegrees = 360 / entriesSettings.entriesToDisplay;
        currentSegmentIndex =
          Math.floor(normalizedRotation / sliceAngleDegrees) %
          entriesSettings.entriesToDisplay;
      } else {
        // Use getIndexAtPointer for the actual participant segment index
        currentSegmentIndex = getIndexAtPointer(
          currentRotation,
          appearanceSettings.arrowPosition,
          shouldSliceEntries,
          entriesSettings.entriesToDisplay,
          numSectors,
          participants.length,
        );
      }
      const segmentChanged =
        currentSegmentIndex !== lastSegmentIndexRef.current;
      const cycleCountChanged = cycleCount !== lastCycleCountRef.current;

      // Update sliding window when segment boundary is crossed
      if (
        shouldSliceEntries &&
        participants.length > Number(entriesSettings.entriesToDisplay) &&
        segmentChanged &&
        lastSegmentIndexRef.current !== -1
      ) {
        // Determine rotation direction from previous rotation
        const rotationDelta =
          currentRotation - previousRotationForWindowRef.current;
        let normalizedDelta = rotationDelta;
        if (normalizedDelta > 180) {
          normalizedDelta -= 360;
        } else if (normalizedDelta < -180) {
          normalizedDelta += 360;
        }

        // Shift the window: clockwise (negative delta) = shift forward, counterclockwise = shift backward
        const direction = normalizedDelta < 0 ? 1 : -1;

        // if (direction > 0) {
        //   // Shift forward: remove first element, add next element at the end
        //   const newArray = [...visibleParticipantsRef.current];
        //   if (newArray.length > 0) {
        //     const removedIndex = participants.indexOf(newArray[currentSegmentIndex]);
        //     const nextIndex = (removedIndex + entriesToDisplay) % participants.length;
        //     newArray.shift();
        //     newArray.push(participants[nextIndex]);
        //     console.log(newArray, "newArray 1", nextIndex)
        //     visibleParticipantsRef.current = newArray;
        //   }
        // } else {
        //   // Shift backward: remove last element, add previous element at the beginning
        //   const newArray = [...visibleParticipantsRef.current];
        //   if (newArray.length > 0) {
        //     const removedIndex = participants.indexOf(newArray[newArray.length - 1]);
        //     const prevIndex = (removedIndex - entriesToDisplay + participants.length) % participants.length;
        //     newArray.pop();
        //     newArray.unshift(participants[prevIndex]);
        //     console.log(newArray, "newArray 2")
        //     visibleParticipantsRef.current = newArray;
        //   }
        // }

        // Update previous rotation for next boundary crossing
        previousRotationForWindowRef.current = currentRotation;
      } else if (!segmentChanged) {
        // Update previous rotation even if segment didn't change (for next frame)
        previousRotationForWindowRef.current = currentRotation;
      }

      // Initialize or recreate base canvas if needed
      // Update when: canvas doesn't exist, needs redraw, segment changes, or cycle count changes (for sliding window)
      if (
        !baseWheelCanvasRef.current ||
        needsBaseRedrawRef.current ||
        segmentChanged ||
        cycleCountChanged ||
        isShuffle?.current
      ) {
        // console.log(shuffled, "shuffled", isShuffle?.current)
        // Create base canvas if it doesn't exist
        if (!baseWheelCanvasRef.current) {
          baseWheelCanvasRef.current = document.createElement("canvas");
        }

        const baseCanvas = baseWheelCanvasRef.current;
        baseCanvas.width = actualSize;
        baseCanvas.height = actualSize;

        const baseCtx = baseCanvas.getContext("2d", {
          alpha: false,
          desynchronized: false,
          willReadFrequently: false,
        })!;
        baseCtx.scale(dpr, dpr);

        // Draw base wheel (only when segment changes or needs redraw)
        drawBaseWheel(
          baseCtx,
          cycleCount,
          shouldSliceEntries,
          Number(entriesSettings.entriesToDisplay),
          numSectors,
          participantsToDisplay,
          participants,
          sliceAngle,
          radius,
          displaySize,
          wheelData,
          appearanceSettings.appearanceActiveTab,
          currentRotation,
          appearanceSettings.arrowPosition,
          appearanceSettings.spinDirection,
        );
        // console.log(currentSegmentIndex, "currentSegmentIndex")
        // Update tracking
        lastSegmentIndexRef.current = currentSegmentIndex;
        lastCycleCountRef.current = cycleCount;
        needsBaseRedrawRef.current = false;
      }

      // Clear main canvas and draw rotated base wheel
      ctx.clearRect(0, 0, displaySize, displaySize);
      ctx.translate(radius, radius);
      ctx.rotate(-currentRotation * (Math.PI / 180));
      ctx.drawImage(
        baseWheelCanvasRef.current,
        -radius,
        -radius,
        displaySize,
        displaySize,
      );
      ctx.rotate(currentRotation * (Math.PI / 180));
      ctx.translate(-radius, -radius);

      // Draw the static indicator (commented out - was for debugging)
      // const indicatorLength = 20;
      // const indicatorWidth = 1;
      // ctx.save();
      // ctx.translate(canvas.width, canvas.height / 2);
      // ctx.beginPath();
      // ctx.moveTo(-indicatorLength, -indicatorWidth / 2);
      // ctx.lineTo(0, -indicatorWidth / 2);
      // ctx.lineTo(0, indicatorWidth / 2);
      // ctx.lineTo(-indicatorLength, indicatorWidth / 2);
      // ctx.closePath();
      // ctx.fillStyle = "red";
      // ctx.fill();
      // ctx.restore();

      // Draw brushed-metal mask overlay if entriesToDisplay is less than total participants
      // The mask is static and creates a "window" effect showing only entriesToDisplay segments
      // The visible window is positioned opposite to the arrow position

      if (shouldSliceEntries && brushedMetalImageRef.current) {
        let noOfEntries = entriesSettings.entriesToDisplay,
          total = Math.max((4 * Math.PI) / noOfEntries, Math.PI / 4),
          startAngle = (-total / 2) * 1.25,
          endAngle = (total / 2) * 1.25;

        let oppositeCenterAngle: number;
        switch (appearanceSettings.arrowPosition) {
          case "3": // Arrow at right (0°) → Mask at left (9 o'clock = Math.PI)
            oppositeCenterAngle = Math.PI; // 180 degrees
            break;
          case "6": // Arrow at bottom (Math.PI/2) → Mask at top (12 o'clock = -Math.PI/2)
            oppositeCenterAngle = -Math.PI / 2; // -90 degrees
            break;
          case "9": // Arrow at left (Math.PI) → Mask at right (3 o'clock = 0)
            oppositeCenterAngle = 0; // 0 degrees
            break;
          case "12": // Arrow at top (-Math.PI/2) → Mask at bottom (6 o'clock = Math.PI/2)
            oppositeCenterAngle = Math.PI / 2; // 90 degrees
            break;
          default:
            oppositeCenterAngle = Math.PI; // Default to left (9 o'clock)
        }

        ctx.save();
        ctx.translate(radius, radius);
        ctx.rotate(oppositeCenterAngle);

        const outerRadius = radius;
        const innerRadius = 0;
        const lineWidth = outerRadius - innerRadius + 8;
        const arcRadius = (outerRadius + innerRadius) / 2;

        // For wheel mode, use the brushed metal pattern
        // In pot mode, the pot image is rendered as HTML element, not on canvas
        if (
          appearanceSettings?.wheelType === "premium" ||
          appearanceSettings?.spinDirection === "counterclockwise" ||
          (appearanceSettings?.wheelType === "pot" &&
            appearanceSettings.arrowPosition !== "3" &&
            brushedMetalImageRef.current)
        ) {
          // console.log("here")
          const pattern = ctx.createPattern(
            brushedMetalImageRef.current,
            "repeat",
          );
          if (pattern) {
            ctx.lineWidth = lineWidth;
            ctx.strokeStyle = pattern;

            // shadow settings
            ctx.shadowColor = "rgba(0,0,0,0.5)";
            ctx.shadowBlur = 10;
            ctx.shadowOffsetX = 4;
            ctx.shadowOffsetY = 4;

            ctx.beginPath();
            ctx.arc(0, 0, arcRadius, startAngle, endAngle);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    },
    [
      wheelData,
      appearanceSettings.wheelSize,
      entriesSettings.entriesToDisplay,
      participants,
      numSectors,
      appearanceSettings.arrowPosition,
      appearanceSettings.wheelType,
      brushedMetalImageRef,
      appendSegment,
      appearanceSettings.appearanceActiveTab,
      appearanceSettings?.spinDirection,
      drawBaseWheel,
    ],
  );

  // Mark base canvas for redraw when participants or wheel data changes
  useEffect(() => {
    needsBaseRedrawRef.current = true;
    lastSegmentIndexRef.current = -1; // Reset segment tracking
    lastCycleCountRef.current = -1; // Reset cycle count tracking
  }, [wheelData, appearanceSettings.appearanceActiveTab]);

  // Sync rotation for window tracking (don't reset visibleParticipantsRef on rotation)
  useEffect(() => {
    previousRotationForWindowRef.current = rotation;
  }, [rotation]);

  // Initialize visible participants array ONLY when participants or entriesToDisplay actually changes
  // This effect only runs when participants array reference or entriesToDisplay changes
  useEffect(() => {
    if (shuffled) {
      return;
    }
    const shouldSliceEntries =
      entriesSettings.entriesToDisplay < participants.length;
    if (shouldSliceEntries && participants.length > 0) {
      // Reset visible participants when participants or entriesToDisplay changes
      // Start with first entriesToDisplay participants
      visibleParticipantsRef.current = participants.slice(
        0,
        entriesSettings.entriesToDisplay,
      );
      // Initialize sliding window indices (reset flag to allow reinitialization)
      indicesInitializedRef.current = false;
      dstIndexRef.current = 0;
      srcIndexRef.current = entriesSettings.entriesToDisplay;
      isSlidingWindowRef.current = false;
      // console.log("hereasd", visibleParticipantsRef.current);
      // indicesInitializedRef.current = true;
    } else {
      visibleParticipantsRef.current = participants;
      // Reset indices when not using sliding window
      dstIndexRef.current = 0;
      srcIndexRef.current = 0;
      indicesInitializedRef.current = false;
      isSlidingWindowRef.current = false;
    }
  }, [
    shuffled,
    participants,
    entriesSettings.entriesToDisplay,
    appearanceSettings.spinDirection,
    appearanceSettings.wheelSize,
    appearanceSettings.logoSize,
    appearanceSettings.arrowPosition,
    appearanceSettings.selectedRim,
    appearanceSettings.selectedLogo,
    appearanceSettings.selectedArrow,
    appearanceSettings.selectedStand,
    appearanceSettings.hideWheelStand,
    appearanceSettings.hideWheelLogo,
    appearanceSettings.hideWheelRim,
    appearanceSettings.hideTitle,
  ]);

  // Sync rotationRef with rotation state when not spinning
  useEffect(() => {
    rotationRef.current = rotation;
  }, [rotation]);

  // Restart wheel animation state whenever any wheel-related settings change,
  // so that the animation always starts from the first position again,
  // aligned with the current arrow position instead of always at 3 o'clock.
  useEffect(() => {
    if (spinning || shuffled) return;

    // Compute a base rotation that keeps the pointer alignment consistent
    // for different arrow positions. getIndexAtPointer internally adds:
    //  +90° for "6", +180° for "9", +270° for "12".
    // By starting at the negative of those offsets, we normalize so that
    // the "first" sector aligns under the current arrow.
    let baseRotation = 0;
    switch (appearanceSettings.arrowPosition) {
      case "6":
        baseRotation = -90;
        break;
      case "9":
        baseRotation = -180;
        break;
      case "12":
        baseRotation = -270;
        break;
      case "3":
      default:
        baseRotation = 0;
        break;
    }

    // Reset rotation and related tracking refs to this arrow-aware base rotation
    rotationRef.current = baseRotation;
    previousRotationForWindowRef.current = baseRotation;
    setRotation(baseRotation);

    // Reset sliding window state so it starts from the first entry again
    const shouldSliceEntries =
      entriesSettings.entriesToDisplay < participants.length;
    if (shouldSliceEntries && participants.length > 0) {
      console.log("setting changed");
      visibleParticipantsRef.current = participants.slice(
        0,
        entriesSettings.entriesToDisplay,
      );
      dstIndexRef.current = 0;
      srcIndexRef.current = entriesSettings.entriesToDisplay;
      indicesInitializedRef.current = false;
      isSlidingWindowRef.current = false;
    } else {
      visibleParticipantsRef.current = participants;
      dstIndexRef.current = 0;
      srcIndexRef.current = 0;
      indicesInitializedRef.current = false;
      isSlidingWindowRef.current = false;
    }

    // Force base canvas redraw with the new configuration
    needsBaseRedrawRef.current = true;
    lastSegmentIndexRef.current = -1;
    lastCycleCountRef.current = -1;
  }, [
    appearanceSettings,
    entriesSettings,
    duringSpinSettings,
    afterSpinSettings,
    participants.length,
    spinning,
    setRotation,
    shuffled,
  ]);

  // Redraw wheel when drawWheel function changes or metal image loads (but not during spinning)
  useEffect(() => {
    if (canvasRef.current && !spinning) {
      drawWheel();
    }
  }, [drawWheel, metalImageLoaded, spinning]);

  // Idle spin animation - subtle continuous rotation
  useEffect(() => {
    if (
      !appearanceSettings.idleSpinEnabled ||
      spinning ||
      isReplaying ||
      showPopup
    )
      return;

    let animationId: number;
    const idleSpeed = 0.3; // Very slow, subtle rotation
    const isClockWise =
      appearanceSettings.spinDirection === "clockwise" ||
      appearanceSettings.spinDirection === "cw";

    const animate = () => {
      // Very slow, smooth rotation - update ref and draw directly
      // Apply spin direction: clockwise subtracts, counterclockwise adds
      rotationRef.current = isClockWise
        ? rotationRef.current - idleSpeed
        : rotationRef.current + idleSpeed;
      drawWheel(rotationRef.current);
      animationId = requestAnimationFrame(animate);
    };

    animationId = requestAnimationFrame(animate);

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [
    appearanceSettings.idleSpinEnabled,
    spinning,
    isReplaying,
    showPopup,
    drawWheel,
    appearanceSettings.spinDirection,
  ]);

  // Define determineWinner before startSpin since startSpin depends on it
  const determineWinner = useCallback(
    (
      finalRotation: number,
      isReplay: boolean,
      participantsSnapshot?: any[],
    ) => {
      // When shuffleBeforeSpin is used, dataref.current contains the shuffled array that was used to draw the wheel
      // We need to use this array for all calculations to ensure the winner index matches what was actually displayed
      const participantsArrayForCalculation =
        participantsSnapshot && participantsSnapshot.length > 0
          ? participantsSnapshot
          : duringSpinSettings.shuffleBeforeSpin &&
              dataref.current &&
              dataref.current.length > 0
            ? dataref.current
            : participants;

      // Use getIndexAtPointer to ensure consistency with how we calculate segment indices
      // const shouldSliceEntries =
      //   entriesSettings.entriesToDisplay <
      //   participantsArrayForCalculation.length;

      const shouldSliceEntries =
        !scheduledSpinRef.current &&
        entriesSettings.entriesToDisplay <
          participantsArrayForCalculation.length;
      let winningSectorIndex: number;

      if (
        shouldSliceEntries &&
        participantsArrayForCalculation.length >
          entriesSettings.entriesToDisplay
      ) {
        // When using sliding window, find which visible segment the arrow points at
        // Then get the participant from the visibleParticipantsRef array
        let adjustedRotation = finalRotation;
        if (appearanceSettings.arrowPosition === "6") {
          adjustedRotation += 90;
        } else if (appearanceSettings.arrowPosition === "9") {
          adjustedRotation += 180;
        } else if (appearanceSettings.arrowPosition === "12") {
          adjustedRotation += 270;
        }
        const normalizedRotation = ((adjustedRotation % 360) + 360) % 360;
        const sliceAngleDegrees = 360 / entriesSettings.entriesToDisplay;
        const visibleSegmentIndex =
          Math.floor(normalizedRotation / sliceAngleDegrees) %
          entriesSettings.entriesToDisplay;

        // Since we reverse the display array in drawBaseWheel, we need to reverse the index
        // Segment 0 shows the last participant, segment N-1 shows the first participant
        // Note: Spin direction doesn't affect this calculation because segments are at fixed angles
        // regardless of drawing order - the reversal is consistent for both clockwise and counterclockwise
        const reversedIndex =
          Number(entriesSettings.entriesToDisplay) - 1 - visibleSegmentIndex;
        const participantsList =
          appearanceSettings?.spinDirection === "clockwise"
            ? [...visibleParticipantsRef.current]
            : [...visibleParticipantsRef.current]?.reverse();
        // Get the participant name from the visible participants array using reversed index
        const winnerNameFromVisible = participantsList[reversedIndex];
        // Find its index in the array that was used to draw the wheel (shuffled if shuffleBeforeSpin was used)
        winningSectorIndex = participantsArrayForCalculation.indexOf(
          winnerNameFromVisible,
        );
        if (winningSectorIndex === -1) {
          // Fallback to getIndexAtPointer if not found
          winningSectorIndex = getIndexAtPointer(
            finalRotation,
            appearanceSettings.arrowPosition,
            shouldSliceEntries,
            entriesSettings.entriesToDisplay,
            participantsArrayForCalculation.length,
            participantsArrayForCalculation.length,
          );
          // Reverse the index since display is reversed
          winningSectorIndex =
            participantsArrayForCalculation.length - 1 - winningSectorIndex;
        }
      } else {
        // For non-sliding window, also need to account for reversed display
        const calculatedIndex = getIndexAtPointer(
          finalRotation,
          appearanceSettings.arrowPosition,
          shouldSliceEntries,
          entriesSettings.entriesToDisplay,
          participantsArrayForCalculation.length,
          participantsArrayForCalculation.length,
        );
        // Reverse the index since display is reversed
        winningSectorIndex =
          participantsArrayForCalculation.length - 1 - calculatedIndex;
      }
      setWinnerIndex(winningSectorIndex);

      // Determine winner name - use the array that was used to draw the wheel
      const winnerName = participantsArrayForCalculation[winningSectorIndex];

      setPopupWinner(winnerName);

      if (!isReplay) {
        updateEntriesSettings("result", [
          ...(entriesSettings.result || []),
          winnerName,
        ]);
      }

      // Set popup immediately to prevent idle spin glitch
      setShowPopup(true);

      // Restore original participants order if shuffleBeforeSpin was used
      if (
        duringSpinSettings.shuffleBeforeSpin &&
        originalParticipants.length > 0
      ) {
        // updateEntriesSettings('entries', [...originalParticipants]);
        setOriginalParticipants([]); // Clear the saved order
        // Clear dataref after winner is determined to prevent stale data
        dataref.current = null;
      }

      setTimeout(() => {
        if (
          afterSpinSettings.autoRemoveCheck &&
          participants.length > Number(process.env.NEXT_PUBLIC_MIN_ENTRY || 3)
        ) {
          // Use winnerName to remove the winner, since participants array may have been restored
          // to original order after shuffleBeforeSpin, making the index incorrect
          updateEntriesSettings(
            "entries",
            participants.filter(
              (x: any, index: any) => index !== winningSectorIndex,
            ),
          );
        }
      }, 500);
      audioRef.current?.pause();
      audioRef.current.currentTime = 0;
    },
    [
      // numSectors,
      appearanceSettings.arrowPosition,
      participants,
      entriesSettings.entriesToDisplay,
      entriesSettings.result,
      setWinnerIndex,
      setPopupWinner,
      updateEntriesSettings,
      setShowPopup,
      duringSpinSettings.shuffleBeforeSpin,
      originalParticipants,
      setOriginalParticipants,
      afterSpinSettings.autoRemoveCheck,
      dataref,
      audioRef,
    ],
  );

  const startSpin = useCallback(
    // (isReplay = false) => {
    (isReplay = false, forcedWinnerIndex?: number) => {
      setClickonSpin(false);
      if (spinning) return;
      // Clear previous winner when starting a new spin
      setPopupWinner(null);
      setShowPopup(false);

      // When shuffleBeforeSpin is enabled, capture the FINAL shuffled array at the start of the spin
      // This ensures we use the exact array that was displayed when the spin started
      // The participants array at this point is the final shuffled array after the shuffle animation completed
      if (!isReplay && duringSpinSettings.shuffleBeforeSpin) {
        // Save the current participants array as the final shuffled array
        // This is the array that will be used to draw the wheel during the spin
        dataref.current = [...participants];
      } else if (!isReplay && !duringSpinSettings.shuffleBeforeSpin) {
        // Clear dataref if shuffleBeforeSpin is not enabled
        dataref.current = null;
      }

      setSpinning(true);
      setIsReplaying(isReplay);

      const segmentAngle = 360 / numSectors; // degrees per slice
      let lastTickIndex = Math.floor(
        (((rotation % 360) + 360) % 360) / segmentAngle,
      );

      // Use saved data for replay, or generate new data for normal spin
      let spinData: any;
      if (isReplay && lastSpinData) {
        spinData = lastSpinData;
      } else {
        // Generate new spin data
        const rotationsPerSecond =
          duringSpinSettings.speed === "slow" ? 0.7 : 0.5;

        // const spinDuration = duringSpinSettings.spinTime * 1000; // ms
        const spinDuration = 30000; // 20 seconds

        // use a small random jitter so the result is not deterministic
        const jitter = 0.9 + Math.random() * 0.2; // 0.9..1.1

        // total rotations proportional to time and chosen rps
        // const totalRotations =
        //   rotationsPerSecond * (spinDuration / 1000) * jitter;
        // const totalRotation = totalRotations * 360; // degrees

        // // signed rotation depending on direction
        // const signedTotalRotation =
        //   appearanceSettings.spinDirection === "clockwise"
        //     ? -totalRotation
        //     : totalRotation;

        let signedTotalRotation: number;

        if (
          !isReplay &&
          typeof forcedWinnerIndex === "number" &&
          forcedWinnerIndex >= 0 &&
          forcedWinnerIndex < numSectors
        ) {
          // During scheduled spin, display all participants.
          // determineWinner reverses the geometric index, so calculate
          // the corresponding segment here.
          const targetSegmentIndex = numSectors - 1 - forcedWinnerIndex;
          const segmentAngle = 360 / numSectors;

          let arrowOffset = 0;

          switch (appearanceSettings.arrowPosition) {
            case "6":
              arrowOffset = 90;
              break;
            case "9":
              arrowOffset = 180;
              break;
            case "12":
              arrowOffset = 270;
              break;
            default:
              arrowOffset = 0;
          }

          const targetAdjustedRotation =
            (targetSegmentIndex + 0.5) * segmentAngle;

          const targetRotation =
            (((targetAdjustedRotation - arrowOffset) % 360) + 360) % 360;

          const currentNormalizedRotation = ((rotation % 360) + 360) % 360;

          const isClockwise =
            appearanceSettings.spinDirection === "clockwise" ||
            appearanceSettings.spinDirection === "cw";

          const remainingRotation = isClockwise
            ? (currentNormalizedRotation - targetRotation + 360) % 360
            : (targetRotation - currentNormalizedRotation + 360) % 360;

          // Keep multiple full rotations, then land exactly on the target.
          const fullRotations = 5;

          signedTotalRotation = isClockwise
            ? -(fullRotations * 360 + remainingRotation)
            : fullRotations * 360 + remainingRotation;
        } else {
          const totalRotations =
            rotationsPerSecond * (spinDuration / 1000) * jitter;

          const totalRotation = totalRotations * 360;

          signedTotalRotation =
            appearanceSettings.spinDirection === "clockwise"
              ? -totalRotation
              : totalRotation;
        }

        // Save the current participants order (which is shuffled if shuffleBeforeSpin was used)
        // When shuffleBeforeSpin is enabled, dataref.current contains the final shuffled order
        const currentParticipantsOrder =
          duringSpinSettings.shuffleBeforeSpin &&
          dataref.current &&
          dataref.current.length > 0
            ? [...dataref.current]
            : [...participants];

        spinData = {
          startRotation: rotation,
          totalRotation: signedTotalRotation,
          spinDuration,
          jitter,
          timestamp: Date.now(),
          originalParticipants:
            duringSpinSettings.shuffleBeforeSpin &&
            originalParticipants.length > 0
              ? [...originalParticipants]
              : null,
          shuffledParticipants: duringSpinSettings.shuffleBeforeSpin
            ? currentParticipantsOrder
            : null,
          activeParticipants: currentParticipantsOrder,
        };

        // Save spin data for future replay (only for normal spins, not replays)
        if (!isReplay) {
          setLastSpinData(spinData);
        }
      }

      const easing = (t: number) => {
        // Smooth deceleration throughout the entire spin
        return 1 - Math.pow(1 - t, 5);
      };

      let startTime: number | null = null;

      const animate = (time: number) => {
        if (startTime === null) startTime = time;
        const elapsed = time - startTime;
        const t = Math.min(elapsed / spinData.spinDuration, 1);

        const easeT = easing(t);

        // Apply easing to the total rotation so velocity tapers to zero
        const currentRotation =
          spinData.startRotation + spinData.totalRotation * easeT;

        // Update ref instead of state to avoid re-renders during animation
        rotationRef.current = currentRotation;

        // Draw wheel directly with current rotation (bypasses React render cycle)
        drawWheel(currentRotation);

        // play tick when pointer crosses into a new segment
        const normalized = ((currentRotation % 360) + 360) % 360;
        const currentTickIndex = Math.floor(normalized / segmentAngle);
        if (currentTickIndex !== lastTickIndex) {
          // crossed a divider
          // tickAudioRef.current.currentTime = 0;
          // tickAudioRef.current.play().catch(() => {});
          lastTickIndex = currentTickIndex;
        }

        if (elapsed < spinData.spinDuration) {
          requestAnimationFrame(animate);
        } else {
          // Only update state when animation completes
          setRotation(currentRotation);
          setSpinning(false);
          setIsReplaying(false);
          const finalRotation = ((currentRotation % 360) + 360) % 360;
          determineWinner(finalRotation, isReplay, spinData.activeParticipants);
        }
      };

      requestAnimationFrame(animate);
      // audioRef.current?.play();
      audioRef.current.play().catch((error: DOMException) => {
        if (error.name === "NotAllowedError") {
          console.log("Audio playback blocked until user interaction.");
        } else {
          console.error("Audio playback error:", error);
        }
      });
    },
    [
      spinning,
      shuffled,
      duringSpinSettings.shuffleBeforeSpin,
      rotation,
      numSectors,
      duringSpinSettings.speed,
      duringSpinSettings.spinTime,
      appearanceSettings.spinDirection,
      participants,
      originalParticipants,
      lastSpinData,
      setSpinning,
      setIsReplaying,
      setRotation,
      setClickonSpin,
      setPopupWinner,
      setShowPopup,
      determineWinner,
      drawWheel,
    ],
  );

  const replaySpin = useCallback(() => {
    if (spinning || !lastSpinData) return;
    // Reset rotation to the starting position of the last spin for accurate replay
    setRotation(lastSpinData.startRotation);

    // Restore original participants order if it was saved
    if (lastSpinData.originalParticipants) {
      updateEntriesSettings("entries", [...lastSpinData.originalParticipants]);
      setOriginalParticipants([...lastSpinData.originalParticipants]);
    }

    // Restore shuffled participants order for replay if it was saved
    if (
      lastSpinData.shuffledParticipants &&
      lastSpinData.shuffledParticipants.length > 0
    ) {
      dataref.current = [...lastSpinData.shuffledParticipants];
      updateEntriesSettings("entries", [...lastSpinData.shuffledParticipants]);
    } else {
      // Clear dataref if no shuffled participants were saved
      // Use the current participants array (which should match the original if shuffleBeforeSpin wasn't used)
      dataref.current = null;
      if (!lastSpinData.originalParticipants) {
        // If no original participants were saved, keep current participants
        // This handles the case where shuffleBeforeSpin wasn't used
      }
    }

    startSpin(true);
  }, [spinning, lastSpinData, setRotation, updateEntriesSettings, startSpin]);

  const changeSpinDirection = useCallback(() => {
    updateAppearanceSettings(
      "spinDirection",
      appearanceSettings.spinDirection === "clockwise"
        ? "counterclockwise"
        : "clockwise",
    );
  }, [appearanceSettings.spinDirection, updateAppearanceSettings]);

  // Memoize event handlers for JSX
  const handleClosePopup = useCallback(() => {
    setShowPopup(false);
  }, []);

  const handleReplayClick = useCallback(() => {
    setShowPopup(false);
    replaySpin();
  }, [replaySpin]);

  const handleWheelClick = useCallback(() => {
    if (participants.length === 0 || spinning || shuffled) return;
    setClickonSpin(true);
    if (duringSpinSettings.shuffleBeforeSpin && !isReplaying) {
      // Save original participants order before shuffling
      setOriginalParticipants([...participants]);
      setShuffled(true);
      isShuffle.current = true;
    } else {
      startSpin();
    }
  }, [
    participants,
    spinning,
    shuffled,
    duringSpinSettings.shuffleBeforeSpin,
    isReplaying,
    startSpin,
    setClickonSpin,
    setOriginalParticipants,
    setShuffled,
  ]);

  const handleControlBarSpin = useCallback(() => {
    setClickonSpin(true);
    if (duringSpinSettings.shuffleBeforeSpin && !isReplaying) {
      // Save original participants order before shuffling
      setOriginalParticipants([...participants]);
      setShuffled(true);
      isShuffle.current = true;
    } else {
      startSpin();
    }
  }, [
    duringSpinSettings.shuffleBeforeSpin,
    isReplaying,
    startSpin,
    setClickonSpin,
    setOriginalParticipants,
    setShuffled,
    participants,
  ]);

  // Automatically start wheel spin at scheduled time
  useEffect(() => {
    if (
      !scheduledAt ||
      !participants.length ||
      !getWinner ||
      autoSpinTriggeredRef.current
    ) {
      return;
    }

    const storageKey = `admin-auto-spin-${scheduledAt}`;

    // Check whether the scheduled spin has already happened.
    if (localStorage.getItem(storageKey) === "done") {
      autoSpinTriggeredRef.current = true;
      return;
    }

    const scheduledTime = new Date(scheduledAt).getTime();

    if (Number.isNaN(scheduledTime)) {
      console.error("Invalid scheduled time:", scheduledAt);
      return;
    }

    // If the scheduled time has passed, execute immediately.
    const delay = Math.max(scheduledTime - Date.now(), 0);

   const timer = window.setTimeout(async () => {
  if (
    autoSpinTriggeredRef.current ||
    autoSpinRequestStartedRef.current
  ) {
    return;
  }

  if (spinning || shuffled) {
    return;
  }

  // Lock immediately, before calling the API.
  autoSpinRequestStartedRef.current = true;
  autoSpinTriggeredRef.current = true;

  try {
    const response = await getWinner();

    const winnerData =
      response?.data?.data || response?.data || response;

    if (!winnerData) {
      console.error("Unable to get scheduled winner");
      return;
    }

    if (
      typeof winnerData.winnerIndex !== "number" ||
      winnerData.winnerIndex < 0 ||
      winnerData.winnerIndex >= participants.length
    ) {
      console.error("Invalid backend winner index:", winnerData);
      return;
    }

    if (
      participants[winnerData.winnerIndex] !==
      winnerData.winnerName
    ) {
      console.error("Backend winner does not match participants");
      return;
    }

    scheduledSpinRef.current = true;
    scheduledWinnerRef.current = winnerData;

    localStorage.setItem(storageKey, "done");

    if (duringSpinSettings.shuffleBeforeSpin) {
      setClickonSpin(true);
      setOriginalParticipants([...participants]);
      setShuffled(true);
      isShuffle.current = true;
    } else {
      startSpin(false, winnerData.winnerIndex);
      scheduledWinnerRef.current = null;
    }
  } catch (error) {
    console.error("Scheduled auto-spin failed:", error);
  }
}, delay);

    return () => window.clearTimeout(timer);
  }, [
    scheduledAt,
    participants,
    getWinner,
    spinning,
    shuffled,
    duringSpinSettings.shuffleBeforeSpin,
    startSpin,
    setOriginalParticipants,
    setShuffled,
  ]);

  const handleShuffleClick = useCallback(() => {
    setShuffled(true);
    isShuffle.current = true;
  }, [setShuffled]);

  // Initialize after-spin audio
  useEffect(() => {
    audioRef2.current = new Audio(afterSpinSettings.music2);

    const volume = Number(afterSpinSettings?.volume2);

    audioRef2.current.volume = Number.isFinite(volume)
      ? Math.min(Math.max(volume / 100, 0), 1)
      : 1;

    return () => {
      audioRef2.current?.pause();
      audioRef2.current = null;
    };
  }, [afterSpinSettings.music2]);

  // Initialize during-spin audio
  useEffect(() => {
    audioRef.current = new Audio(duringSpinSettings.music);

    const volume = Number(duringSpinSettings?.volume);

    audioRef.current.volume = Number.isFinite(volume)
      ? Math.min(Math.max(volume / 100, 0), 1)
      : 1;

    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, [duringSpinSettings.music]);

  // Update during-spin volume
  useEffect(() => {
    if (!audioRef.current) return;

    const volume = Number(duringSpinSettings?.volume);

    audioRef.current.volume = Number.isFinite(volume)
      ? Math.min(Math.max(volume / 100, 0), 1)
      : 1;
  }, [duringSpinSettings?.volume]);

  // Update after-spin volume
  useEffect(() => {
    if (!audioRef2.current) return;

    const volume = Number(afterSpinSettings?.volume2);

    audioRef2.current.volume = Number.isFinite(volume)
      ? Math.min(Math.max(volume / 100, 0), 1)
      : 1;
  }, [afterSpinSettings?.volume2]);

  // Play/pause after-spin audio
  useEffect(() => {
    if (showPopup && afterSpinSettings.music2) {
      audioRef2.current?.play().catch(console.error);
    } else if (audioRef2.current) {
      audioRef2.current.pause();
      audioRef2.current.currentTime = 0;
    }
  }, [showPopup, afterSpinSettings.music2]);

  // Listen for fullscreen changes (for non-iOS devices)
  useEffect(() => {
    const handleFullscreenChange = () => {
      // Only update if not iOS (iOS uses fake fullscreen managed by context)
      if (!isIOS()) {
        setIsFullScreen(!!document.fullscreenElement);
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange,
      );
      document.removeEventListener(
        "mozfullscreenchange",
        handleFullscreenChange,
      );
      document.removeEventListener(
        "MSFullscreenChange",
        handleFullscreenChange,
      );
    };
  }, [setIsFullScreen]);

  const canvasSize = useMemo(() => {
    const size =
      wheelSizes[appearanceSettings.wheelSize as keyof typeof wheelSizes] ||
      wheelSizes.normal;
    return {
      width: `${size}px`,
      height: `${size}px`,
    };
  }, [appearanceSettings.wheelSize]);

  const isPotVisible = useMemo(() => {
    return (
      appearanceSettings?.wheelType === "pot" &&
      appearanceSettings.arrowPosition === "3" &&
      appearanceSettings?.spinDirection === "clockwise" &&
      entriesSettings.entriesToDisplay < participants.length
    );
  }, [
    appearanceSettings?.wheelType,
    appearanceSettings.arrowPosition,
    appearanceSettings?.spinDirection,
    entriesSettings.entriesToDisplay,
    participants,
  ]);

  const potDetail = useMemo(() => {
    return getPotDetail(appearanceSettings?.potType);
  }, [isPotVisible, appearanceSettings?.potType]);

  return (
    <>
      <div
        ref={wheelContainerRef}
        className={`wheel-container-wrapper h-full relative ${
          isFullScreen
            ? "fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center overflow-hidden"
            : ""
        }`}
        style={isFullScreen ? { width: "100vw", height: "100vh" } : {}}
      >
        {/* Exit Fullscreen Button - Always visible when in fullscreen, more prominent on mobile */}
        {isFullScreen && (
          <button
            onClick={() => {
              if (isIOS()) {
                // iOS: Just toggle the fake fullscreen state
                setIsFullScreen(false);
              } else if (document.fullscreenElement) {
                document.exitFullscreen().catch((err) => {
                  console.error("Failed to exit full screen:", err);
                  setIsFullScreen(false);
                });
              } else if ((document as any).webkitFullscreenElement) {
                (document as any).webkitExitFullscreen();
              } else if ((document as any).mozFullScreenElement) {
                (document as any).mozCancelFullScreen();
              } else if ((document as any).msFullscreenElement) {
                (document as any).msExitFullscreen();
              } else {
                // Fallback: just toggle the state
                setIsFullScreen(false);
              }
            }}
            className="fixed top-3 right-3 sm:top-4 sm:right-4 z-[200] bg-black/80 hover:bg-black text-white rounded-full p-2.5 sm:p-3 md:p-4 shadow-xl transition-all duration-200 flex items-center justify-center backdrop-blur-sm"
            aria-label="Exit fullscreen"
          >
            <IoClose className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7" />
          </button>
        )}
        {/* Full screen confetti video */}
        {showPopup &&
          popupWinner &&
          afterSpinSettings.confetti &&
          afterSpinSettings.confetti !== "" && (
            <div className="fixed inset-0 flex items-center justify-center z-[113] overflow-hidden pointer-events-none">
              <video
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
              >
                <source src={afterSpinSettings.confetti} type="video/webm" />
              </video>
            </div>
          )}
        {/* {showPopup && popupWinner && ( */}
        <Dialog
          open={showPopup}
          onClose={handleClosePopup}
          title={
            appearanceSettings.hideTitle
              ? ""
              : afterSpinSettings.displayMessageAfterSpin
          }
          width="w-[95vw] sm:w-[90vw] md:w-[500px] z-[115]"
          disableScroll
        >
          {showPopup && popupWinner && !afterSpinSettings.confetti && (
            <Confetti />
          )}
          <div className="flex flex-col items-center gap-2">
            <h3 className="text-xl sm:text-2xl text-center px-2">
              {capitalize(popupWinner || "")}
            </h3>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 justify-end mt-4 sm:mt-6 w-full">
            <button
              className="bg-secondary/80 cursor-pointer text-white px-4 py-2 rounded-2xl text-sm sm:text-base w-full sm:w-auto"
              onClick={handleClosePopup}
            >
              {t("close")}
            </button>
            {lastSpinData && (
              <button
                className="bg-orange-500 text-white px-4 py-2 rounded-2xl flex items-center justify-center gap-2 hover:bg-orange-600 transition text-sm sm:text-base w-full sm:w-auto"
                onClick={handleReplayClick}
              >
                <FaRedo className="text-sm" />
                {t("replay")}
              </button>
            )}
            {!afterSpinSettings.autoRemoveCheck &&
              participants.length >
                Number(process.env.NEXT_PUBLIC_MIN_ENTRY || 3) && (
                <button
                  className="bg-primary text-white px-4 py-2 rounded-2xl text-sm sm:text-base w-full sm:w-auto"
                  onClick={() => removeWinner()}
                >
                  {t("removeWinner")}
                </button>
              )}
          </div>
        </Dialog>
        {/* )} */}
        <div
          className={`flex items-start scale-75 sm:scale-80 md:scale-90 lg:scale-100 my-2 sm:my-4 justify-center wheel-container h-full`}
          // style={{
          //   height: `${(wheelSizes[wheelSize as keyof typeof wheelSizes] || wheelSizes.normal) + 200}px`
          // }}
        >
          <div className="relative cursor-pointer" onClick={handleWheelClick}>
            {/* 3D Wheel Background */}
            {appearanceSettings.appearanceActiveTab === "3D Wheel" &&
              appearanceSettings.threeDWheelSelect && (
                <ThreeDWheelBackground
                  threeDWheelSelect={appearanceSettings.threeDWheelSelect}
                  wheelSize={appearanceSettings.wheelSize}
                />
              )}

            <canvas
              ref={canvasRef}
              className="z-20 relative pointer-events-none"
              width={
                wheelSizes[
                  appearanceSettings.wheelSize as keyof typeof wheelSizes
                ] || wheelSizes.normal
              }
              height={
                wheelSizes[
                  appearanceSettings.wheelSize as keyof typeof wheelSizes
                ] || wheelSizes.normal
              }
              style={{
                borderRadius: "50%",
                imageRendering: "-webkit-optimize-contrast",
              }}
            />
            <ThreeDWheelStand
              appearanceActiveTab={appearanceSettings.appearanceActiveTab}
              threeDWheelSelect={appearanceSettings.threeDWheelSelect}
              premiumWheelSelect={appearanceSettings.premiumWheelSelect}
              selectedStand={appearanceSettings.selectedStand}
              wheelSize={appearanceSettings.wheelSize}
              hideWheelStand={appearanceSettings.hideWheelStand}
            />

            <ThreeDWheelArrow
              appearanceActiveTab={appearanceSettings.appearanceActiveTab}
              threeDWheelSelect={appearanceSettings.threeDWheelSelect}
              basicWheelArrowSelection={
                appearanceSettings.basicWheelArrowSelection
              }
              selectedArrow={appearanceSettings.selectedArrow}
              arrowPosition={appearanceSettings.arrowPosition}
              wheelSize={appearanceSettings.wheelSize}
            />

            <div className="w-full flex justify-center items-center h-full absolute z-50 top-0 pointer-events-none">
              <Image
                src={
                  appearanceSettings.hideWheelLogo
                    ? "/wheel/basic-logo.svg"
                    : appearanceSettings.appearanceActiveTab === "basicWheel"
                      ? "/wheel/basic-logo.svg"
                      : appearanceSettings.appearanceActiveTab === "3D Wheel" &&
                          appearanceSettings.threeDWheelSelect
                        ? `/wheel/3d/${appearanceSettings.threeDWheelSelect}/logo.webp`
                        : `/wheel/premium/${appearanceSettings.selectedLogo}`
                }
                width={
                  appearanceSettings.logoSize === "1x"
                    ? 60
                    : appearanceSettings.logoSize === "2x"
                      ? 120
                      : 180
                }
                height={
                  appearanceSettings.logoSize === "1x"
                    ? 60
                    : appearanceSettings.logoSize === "2x"
                      ? 120
                      : 180
                }
                alt="center"
              />
            </div>
            {shuffled && (
              <div className="w-full flex justify-center items-center h-full absolute z-50 top-0">
                <CountdownRing
                  shuffled={shuffled}
                  dataref={dataref}
                  setShuffled={setShuffled}
                  isShuffle={isShuffle}
                  start={duringSpinSettings.shuffleTime + 1}
                  participants={participants}
                  updateEntriesSettings={updateEntriesSettings}
                  shuffleBeforeSpin={duringSpinSettings.shuffleBeforeSpin}
                  finishShuffle={() => {
                    if (
                      duringSpinSettings.shuffleBeforeSpin &&
                      clickonSpin &&
                      !isReplaying
                    ) {
                      const scheduledWinner = scheduledWinnerRef.current;

                      if (scheduledWinner) {
                        const shuffledWinnerIndex = participants.indexOf(
                          scheduledWinner.winnerName,
                        );

                        if (shuffledWinnerIndex === -1) {
                          console.error(
                            "Scheduled winner not found after shuffle:",
                            scheduledWinner.winnerName,
                          );
                          scheduledSpinRef.current = false;
                          scheduledWinnerRef.current = null;
                          setClickonSpin(false);
                          return;
                        }

                        startSpin(false, shuffledWinnerIndex);
                        scheduledWinnerRef.current = null;
                      } else {
                        // Existing manual shuffle behavior
                        startSpin();
                      }
                    }
                  }}
                />
              </div>
            )}

            {/* Replay indicator */}
            {isReplaying && (
              <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-50 bg-orange-500 text-white px-3 py-1 rounded-full text-sm font-medium shadow-lg">
                {t("replaying")}
              </div>
            )}
            {appearanceSettings.appearanceActiveTab !== "basicWheel" &&
              !appearanceSettings.hideWheelRim &&
              (() => {
                const currentWheelSize =
                  wheelSizes[
                    appearanceSettings.wheelSize as keyof typeof wheelSizes
                  ] || wheelSizes.normal;
                // Calculate proportional offset (6% of wheel size, matching the -30px for 500px normal size)
                const frameOffset = currentWheelSize * 0.06;
                // Calculate proportional frame size (12% larger, matching +60px for 500px normal size)
                const frameSize = currentWheelSize * 1.12;

                return (
                  <div
                    className="absolute z-10"
                    style={{
                      top: `-${frameOffset}px`,
                      left: `-${frameOffset}px`,
                      width: `${frameSize}px`,
                      height: `${frameSize}px`,
                    }}
                  >
                    <Image
                      src={
                        appearanceSettings.appearanceActiveTab === "3D Wheel" &&
                        appearanceSettings.threeDWheelSelect
                          ? `/wheel/3d/${appearanceSettings.threeDWheelSelect}/frame.webp`
                          : `/wheel/premium/${appearanceSettings.selectedRim}`
                      }
                      width={40}
                      height={40}
                      alt="rim"
                      unoptimized={true}
                      className="w-full h-full"
                    />
                  </div>
                );
              })()}

            {appearanceSettings.appearanceActiveTab !== "basicWheel" &&
              (() => {
                const currentWheelSize =
                  wheelSizes[
                    appearanceSettings.wheelSize as keyof typeof wheelSizes
                  ] || wheelSizes.normal;
                // Calculate proportional border width (4.8% of wheel size, matching 24px for 500px normal size)
                const borderWidth = currentWheelSize * 0.048;

                return (
                  <div
                    className="w-full h-full absolute top-0 rounded-full z-30 border-[#0000004d]"
                    style={{
                      borderWidth: `${borderWidth}px`,
                    }}
                  ></div>
                );
              })()}

            {/* Pot image for pot mode - positioned in grey area (opposite to arrow) */}
            {isPotVisible && (
              <div
                className="absolute z-[55] pointer-events-none"
                style={{
                  // Position the pot image in the grey area (opposite to arrow)
                  ...(() => {
                    const currentWheelSize =
                      wheelSizes[
                        appearanceSettings.wheelSize as keyof typeof wheelSizes
                      ] || wheelSizes.normal;
                    const radius = currentWheelSize / 2;
                    const offsetDistance = radius * 0.4; // ADJUST POSITION: Change 0.4 to move pot closer (smaller) or farther (larger) from center

                    let top = "50%";
                    let left = "50%";
                    let transform = "";

                    // Rotate pot image with the wheel rotation
                    // Negate rotation to match wheel's rotation direction (wheel uses -rotation in canvas)
                    let potRotation = 0; // Rotates with the wheel

                    switch (appearanceSettings.arrowPosition) {
                      case "3": // Arrow at right → Pot at left
                        left = `${50 - (offsetDistance / currentWheelSize) * 100}%`;
                        transform = "translate(-65%, -45%)";
                        potRotation = 20;
                        break;
                      case "6": // Arrow at bottom → Pot at top
                        top = `${50 - (offsetDistance / currentWheelSize) * 100}%`;
                        transform = "translate(-50%, -75%)";
                        potRotation = 120;
                        break;
                      case "9": // Arrow at left → Pot at right
                        left = `${50 + (offsetDistance / currentWheelSize) * 100}%`;
                        transform = "translate(-25%, -50%)";
                        potRotation = -150;
                        break;
                      case "12": // Arrow at top → Pot at bottom
                        top = `${50 + (offsetDistance / currentWheelSize) * 100}%`;
                        transform = "translate(-50%, -20%)";
                        potRotation = 290;
                        break;
                      default:
                        transform = "translate(-75%, -50%)";
                    }

                    return {
                      top,
                      left,
                      transform: `${transform} rotate(${potRotation}deg)`,
                      width: `${currentWheelSize * 0.55}px`, // ADJUST SIZE: Change 0.3 to resize (e.g., 0.4 for larger, 0.2 for smaller)
                      height: "auto",
                    };
                  })(),
                }}
              >
                <Image
                  src={potDetail?.thumbnail}
                  // src="pot.png"
                  alt="pot"
                  width={300}
                  height={300}
                  className="w-full h-auto"
                  priority
                />
              </div>
            )}

            {/* Coin animation for pot mode - positioned at base of pot */}
            {isPotVisible && coinAnimationData && (
              <div
                className="absolute z-[60] pointer-events-none"
                style={{
                  // Position the coin animation at the base of the pot (opposite to arrow)
                  // Calculate position based on arrow position and wheel size
                  ...(() => {
                    const currentWheelSize =
                      wheelSizes[
                        appearanceSettings.wheelSize as keyof typeof wheelSizes
                      ] || wheelSizes.normal;
                    const radius = currentWheelSize / 2;
                    // Position at same location as pot (40% of radius) but slightly lower for base
                    const offsetDistance = radius * 0.4; // Match pot position
                    const baseOffset = radius * 0.15; // Additional offset for pot base

                    let top = "50%";
                    let left = "50%";
                    let transform = "";

                    switch (appearanceSettings.arrowPosition) {
                      case "3": // Arrow at right → Animation at left
                        left = `${50 - (offsetDistance / currentWheelSize) * 100}%`;
                        top = `${50 + (baseOffset / currentWheelSize) * 100}%`; // Slightly below for base
                        transform = "translate(-55%, -100%)";
                        break;
                      case "6": // Arrow at bottom → Animation at top
                        top = `${50 - (offsetDistance / currentWheelSize) * 100}%`;
                        left = `${50 - (baseOffset / currentWheelSize) * 100}%`; // Slightly left for base
                        transform = "translate(30%, -80%)";
                        break;
                      case "9": // Arrow at left → Animation at right
                        left = `${50 + (offsetDistance / currentWheelSize) * 100}%`;
                        top = `${50 - (baseOffset / currentWheelSize) * 100}%`; // Slightly above for base
                        transform = "translate(-20%, 20%)";
                        break;
                      case "12": // Arrow at top → Animation at bottom
                        top = `${50 + (offsetDistance / currentWheelSize) * 100}%`;
                        left = `${50 + (baseOffset / currentWheelSize) * 100}%`; // Slightly right for base
                        transform = "translate(-130%, -30%)";
                        break;
                      default:
                        transform = "translate(-80%, -130%)";
                    }

                    return {
                      top,
                      left,
                      transform,
                      width: `${currentWheelSize * 0.75}px`,
                      height: `${currentWheelSize * 0.75}px`,
                    };
                  })(),
                }}
              >
                <Lottie
                  animationData={coinAnimationData}
                  loop={true}
                  autoplay={true}
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
            )}
          </div>
          {/* {showPopup && popupWinner && (
          <div className="Popup">
            <h2 className="text-white">Congratulations!</h2>
            <h3 className="text-white">{capitalize(popupWinner)}</h3>
          </div>
        )} */}
        </div>
      </div>
      <ControlBar
        startSpin={handleControlBarSpin}
        disabled={participants.length === 0 || spinning}
        clickOnShuffle={handleShuffleClick}
        wheelContainerRef={wheelContainerRef}
      />
    </>
  );
};

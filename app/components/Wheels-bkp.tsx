import React, { useRef, useState, useEffect, useMemo, useCallback } from "react";
import { colors, wheelSizes } from "../common/data";
import { getPremiumWheelColors } from "../common/premiumWheelColors";
import { getBasicWheelColors } from "../common/basicWheelColors";
import {
  getSegmentWheelColors,
} from "../common/segmentWheelColors";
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
import { useTranslations } from "next-intl";

export const capitalize = (str: string) =>
  str?.charAt(0)?.toUpperCase() + str?.slice(1);

// Helper function to get which participant is at a given visible segment index
// when using sliding window (shouldSliceEntries = true)
const getParticipantAtVisibleSegment = (
  visibleSegmentIndex: number,
  currentRotation: number,
  arrowPosition: string,
  entriesToDisplay: number,
  participantsLength: number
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
  const relativePosition = (visibleSegmentIndex - pointerSegment + entriesToDisplay) % entriesToDisplay;

  return (startOffset + relativePosition + participantsLength) % participantsLength;
};

// Helper function to calculate the segment index at the pointer position
export const getIndexAtPointer = (
  currentRotation: number,
  arrowPosition: string,
  shouldSliceEntries: boolean,
  entriesToDisplay: number,
  numSectors: number,
  participantsLength: number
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
  const sliceAngleDegrees = 360 / (shouldSliceEntries ? entriesToDisplay : numSectors);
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
      participantsLength
    );
  }

  return segmentIndex;
};

// Helper functions - pure functions moved outside component for better performance
const validateColor = (color: any): string => {
  if (!color) return "#000000";
  const colorStr = String(color).trim();
  // If it's just '#' or empty, return default
  if (!colorStr || colorStr === '#' || colorStr.length <= 1) return "#000000";
  // If it doesn't start with #, add it
  const hexColor = colorStr.startsWith('#') ? colorStr : `#${colorStr}`;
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

export const Wheels = ({ participants, setParticipants, setResult }: any) => {
  const {
    spinning,
    setSpinning,
    rotation,
    setRotation,
    shuffled,
    setShuffled,
    winnerIndex,
    setWinnerIndex,
    spinDirection,
    setSpinDirection,
    displayMessageAfterSpin,
    music,
    music2,
    volume,
    volume2,
    autoRemoveCheck,
    spinTime,
    shuffleTime,
    shuffleBeforeSpin,
    speed,
    basicWheelArrowSelection,
    setBasicWheelArrowSelection,
    basicWheelPaletteSelect,
    setBasicWheelPaletteSelect,
    customPaletteColors,
    premiumWheelSelect,
    setPremiumWheelSelect,
    threeDWheelSelect,
    setThreeDWheelSelect,
    appearanceActiveTab,
    setAppearanceActiveTab,
    wheelSize,
    setWheelSize,
    logoSize,
    setLogoSize,
    arrowPosition,
    setArrowPosition,
    selectedRim,
    setSelectedRim,
    selectedLogo,
    setSelectedLogo,
    selectedArrow,
    setSelectedArrow,
    selectedStand,
    setSelectedStand,
    hideWheelStand,
    hideWheelLogo,
    hideWheelRim,
    hideTitle,
    lastSpinData,
    setLastSpinData,
    isReplaying,
    setIsReplaying,
    idleSpinEnabled,
    setIdleSpinEnabled,
    entriesToDisplay,
  } = useEditAllSetting();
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
  // Use ref to track rotation during animation to avoid re-renders
  const rotationRef = useRef<number>(rotation);
  // Cache for base wheel canvas (without rotation) and last segment index
  const baseWheelCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastSegmentIndexRef = useRef<number>(-1);
  const lastCycleCountRef = useRef<number>(-1);
  const needsBaseRedrawRef = useRef<boolean>(true);
  // Track the current visible participants array (sliding window)
  const visibleParticipantsRef = useRef<any[]>([]);
  // Track previous rotation for direction detection
  const previousRotationForWindowRef = useRef<number>(rotation);
  // Track sliding window indices for circular buffer approach
  const dstIndexRef = useRef<number>(0); // index in visibleParticipantsRef to overwrite
  const srcIndexRef = useRef<number>(0); // next index in participants[] to take from
  const indicesInitializedRef = useRef<boolean>(false); // track if indices have been initialized

  // Memoize removeWinner callback
  const removeWinner = useCallback(() => {
    setParticipants((prev: any) =>
      prev.filter((x: any, index: any) => index !== winnerIndex)
    );
    setShowPopup(false);
  }, [setParticipants, winnerIndex]);

  // Load brushed metal image
  useEffect(() => {
    if (typeof window !== "undefined") {
      const img = new window.Image();
      img.src = "/brushed-metal.png";
      img.onload = () => {
        brushedMetalImageRef.current = img;
        setMetalImageLoaded(true); // Trigger redraw when image loads
      };
      img.onerror = () => {
        console.warn("Failed to load brushed-metal.png");
      };
    }
  }, []);

  // Memoize wheel data computations
  const wheelData = useMemo(() => {
    const isPremiumWheel =
      appearanceActiveTab === "premiumWheel" &&
      premiumWheelSelect &&
      premiumWheelSelect !== "";
    const isThreeDWheel =
      appearanceActiveTab === "3D Wheel" &&
      threeDWheelSelect &&
      threeDWheelSelect !== "";

    const originalPremiumWheelData = isPremiumWheel
      ? getPremiumWheelColors(premiumWheelSelect)
      : null;

    const premiumWheelData = isPremiumWheel && originalPremiumWheelData
      ? (() => {
        const customSegments = customPaletteColors[premiumWheelSelect];
        const originalSegments = originalPremiumWheelData.segments;

        if (customSegments && customSegments.length >= 6) {
          return {
            ...originalPremiumWheelData,
            segments: customSegments
          };
        } else {
          const expandedSegments = Array.from({ length: 6 }, (_, i) =>
            originalSegments[i % originalSegments.length]
          );
          return {
            ...originalPremiumWheelData,
            segments: expandedSegments
          };
        }
      })()
      : null;

    const threeDWheelData = isThreeDWheel
      ? getSegmentWheelColors(threeDWheelSelect)
      : null;

    const basicWheelData =
      appearanceActiveTab === "basicWheel"
        ? getBasicWheelColors(basicWheelPaletteSelect, customPaletteColors[basicWheelPaletteSelect])
        : null;

    return {
      isPremiumWheel,
      isThreeDWheel,
      premiumWheelData,
      threeDWheelData,
      basicWheelData,
    };
  }, [
    appearanceActiveTab,
    premiumWheelSelect,
    threeDWheelSelect,
    customPaletteColors,
    basicWheelPaletteSelect,
  ]);

  // Function to draw/append a single segment on the wheel
  const appendSegment = useCallback((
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
    appearanceActiveTab: string
  ) => {
    // Draw the segment path
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, startAngle, endAngle);
    ctx.closePath();

    // Apply fill style based on wheel type
    if (wheelData.isPremiumWheel && wheelData.premiumWheelData) {
      // Use premium wheel styling with gradients
      const segmentIdx = segmentIndex % wheelData.premiumWheelData.segments.length;
      const segment = wheelData.premiumWheelData.segments[segmentIdx];

      if (Array.isArray(segment.fill) && segment.fill.length > 1) {
        // Create gradient with validated colors
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
        gradient.addColorStop(0, validateColor(segment.fill[0]));
        gradient.addColorStop(1, validateColor(segment.fill[1]));
        ctx.fillStyle = gradient;
      } else {
        // Single color
        const fillColor = Array.isArray(segment.fill) ? segment.fill[0] : segment.fill;
        ctx.fillStyle = validateColor(fillColor);
      }
    } else if (wheelData.isThreeDWheel && wheelData.threeDWheelData) {
      // Use 3D wheel styling with gradients
      const segmentIdx = segmentIndex % wheelData.threeDWheelData.segments.length;
      const segment = wheelData.threeDWheelData.segments[segmentIdx];

      if (Array.isArray(segment.fill) && segment.fill.length > 1) {
        // Create gradient with validated colors
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
        gradient.addColorStop(0, validateColor(segment.fill[0]));
        gradient.addColorStop(1, validateColor(segment.fill[1]));
        ctx.fillStyle = gradient;
      } else {
        // Single color
        const fillColor = Array.isArray(segment.fill) ? segment.fill[0] : segment.fill;
        ctx.fillStyle = validateColor(fillColor);
      }
    } else if (appearanceActiveTab === "basicWheel" && wheelData.basicWheelData) {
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
      const segmentIdx = segmentIndex % wheelData.premiumWheelData.segments.length;
      const segment = wheelData.premiumWheelData.segments[segmentIdx];
      ctx.fillStyle = segment.color;
    } else if (wheelData.isThreeDWheel && wheelData.threeDWheelData) {
      const segmentIdx = segmentIndex % wheelData.threeDWheelData.segments.length;
      const segment = wheelData.threeDWheelData.segments[segmentIdx];
      ctx.fillStyle = segment.color;
    } else if (appearanceActiveTab === "basicWheel" && wheelData.basicWheelData) {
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
  }, []);

  // Function to draw base wheel (without rotation) to cached canvas
  const drawBaseWheel = useCallback((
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
    spinDirection: string
  ) => {
    // Clear and setup base canvas (context is already scaled)
    baseCtx.clearRect(0, 0, displaySize, displaySize);
    baseCtx.save();
    baseCtx.translate(radius, radius);
    // No rotation for base canvas

    const { isPremiumWheel, isThreeDWheel, premiumWheelData, threeDWheelData, basicWheelData } = wheelData;

    // Apply sliding window logic when shouldSliceEntries is true
    // Following the pattern:
    // - arr = participants (full array)
    // - a = entriesToDisplay (visible window size)
    // - updated = visibleParticipantsRef.current (current visible window)
    // - dst = dstIndexRef.current (index in updated[] to overwrite)
    // - src = srcIndexRef.current (next index in arr[] to take from)
    if (shouldSliceEntries && participants.length > Number(entriesToDisplay)) {
      // Initialize visible participants array if not already set or wrong size
      // But preserve dstIndexRef and srcIndexRef if they're already initialized

      // Only initialize refs if they haven't been initialized yet
      // This prevents reinitialization during normal operation
      if (!indicesInitializedRef.current) {
        console.log("initializing")
        // updated = arr.slice(0, a) - current visible window
        visibleParticipantsRef.current = participants.slice(0, Number(entriesToDisplay));
        // dst = 0 - index in updated[] to overwrite
        dstIndexRef.current = 0;
        // src = a - next index in arr[] to take from
        srcIndexRef.current = Number(entriesToDisplay);
        indicesInitializedRef.current = true;
      }
      // Update sliding window using circular buffer approach (exactly as per pattern)
      // updated[dst] = arr[src % arr.length] - bring next item in (wrap with %)
      visibleParticipantsRef.current[dstIndexRef.current] = participants[srcIndexRef.current % participants.length];
      // dst = (dst + 1) % a - move replacement index
      dstIndexRef.current = (dstIndexRef.current + 1) % Number(entriesToDisplay);
      // src = (src + 1) % arr.length - move source index (wrap around)
      srcIndexRef.current = (srcIndexRef.current + 1) % participants.length;
    }
    console.log(srcIndexRef.current, dstIndexRef.current, "srcIndexRef.current, dstIndexRef.current", visibleParticipantsRef.current)
    // Draw sectors using the appendSegment function
    const sectorsToDraw = shouldSliceEntries ? Number(entriesToDisplay) : numSectors;
    // Use the updated visible participants array if using sliding window
    let displayArray = shouldSliceEntries && participants.length > Number(entriesToDisplay)
      ? visibleParticipantsRef.current
      : participantsToDisplay;

    // Reverse the display array to show participants in descending order (like t10, t9, t8...)
    const reversedDisplayArray = [...displayArray].reverse();

    // Implement direction-based loop logic
    let i = 0;
    const isClockWise = spinDirection === "clockwise" || spinDirection === "cw";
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
        { isPremiumWheel, isThreeDWheel, premiumWheelData, threeDWheelData, basicWheelData },
        appearanceActiveTab
      );
    }

    baseCtx.restore();
  }, [appendSegment, participants]);

  // Memoize drawWheel function to prevent recreation on every render
  // Accept optional rotation parameter to use ref value during animation
  const drawWheel = useCallback((overrideRotation?: number) => {
    const canvas = canvasRef.current!;
    if (!canvas) return;

    // Use override rotation if provided (for animation), otherwise use state
    const currentRotation = overrideRotation !== undefined ? overrideRotation : rotationRef.current;

    // Get original display size
    const displaySize = wheelSizes[wheelSize as keyof typeof wheelSizes] || wheelSizes.normal;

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
      willReadFrequently: false
    })!;

    // Scale context to match the internal canvas size
    ctx.scale(dpr, dpr);
    // console.log(visibleParticipantsRef?.current, "visibleParticipantsRef")
    const radius = displaySize / 2;
    const shouldSliceEntries = Number(entriesToDisplay) < participants.length;
    // Use the sliding window array if available, otherwise use initial slice
    let participantsToDisplay: any[];
    if (shouldSliceEntries && participants.length > Number(entriesToDisplay)) {
      // Use the sliding window array
      if (visibleParticipantsRef.current.length === Number(entriesToDisplay)) {
        participantsToDisplay = visibleParticipantsRef.current;
      } else {
        // Initialize if not set
        participantsToDisplay = participants.slice(0, Number(entriesToDisplay));
        visibleParticipantsRef.current = participantsToDisplay;
      }
    } else {
      participantsToDisplay = participants;
    }
    // When sliced, we divide the wheel into entriesToDisplay segments
    const sliceAngle = (2 * Math.PI) / (shouldSliceEntries ? Number(entriesToDisplay) : numSectors);

    // Use memoized wheel data
    const { isPremiumWheel, isThreeDWheel, premiumWheelData, threeDWheelData, basicWheelData } = wheelData;

    // Calculate cycle number for each position
    let cycleCount = 0;
    if (shouldSliceEntries && participants.length > Number(entriesToDisplay)) {
      let adjustedRotation = currentRotation;
      if (arrowPosition === "6") {
        adjustedRotation += 90;
      } else if (arrowPosition === "9") {
        adjustedRotation += 180;
      } else if (arrowPosition === "12") {
        adjustedRotation += 270;
      }

      const rotationPerCycle = 360 / entriesToDisplay;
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
      if (arrowPosition === "6") {
        adjustedRotation += 90;
      } else if (arrowPosition === "9") {
        adjustedRotation += 180;
      } else if (arrowPosition === "12") {
        adjustedRotation += 270;
      }
      const normalizedRotation = ((adjustedRotation % 360) + 360) % 360;
      const sliceAngleDegrees = 360 / entriesToDisplay;
      currentSegmentIndex = Math.floor(normalizedRotation / sliceAngleDegrees) % entriesToDisplay;
    } else {
      // Use getIndexAtPointer for the actual participant segment index
      currentSegmentIndex = getIndexAtPointer(
        currentRotation,
        arrowPosition,
        shouldSliceEntries,
        entriesToDisplay,
        numSectors,
        participants.length
      );
    }
    const segmentChanged = currentSegmentIndex !== lastSegmentIndexRef.current;
    const cycleCountChanged = cycleCount !== lastCycleCountRef.current;

    // Update sliding window when segment boundary is crossed
    if (shouldSliceEntries && participants.length > Number(entriesToDisplay) && segmentChanged && lastSegmentIndexRef.current !== -1) {
      // Determine rotation direction from previous rotation
      const rotationDelta = currentRotation - previousRotationForWindowRef.current;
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
    if (!baseWheelCanvasRef.current || needsBaseRedrawRef.current || segmentChanged || cycleCountChanged) {
      // Create base canvas if it doesn't exist
      if (!baseWheelCanvasRef.current) {
        baseWheelCanvasRef.current = document.createElement('canvas');
      }

      const baseCanvas = baseWheelCanvasRef.current;
      baseCanvas.width = actualSize;
      baseCanvas.height = actualSize;

      const baseCtx = baseCanvas.getContext("2d", {
        alpha: false,
        desynchronized: false,
        willReadFrequently: false
      })!;
      baseCtx.scale(dpr, dpr);

      // Draw base wheel (only when segment changes or needs redraw)
      drawBaseWheel(
        baseCtx,
        cycleCount,
        shouldSliceEntries,
        Number(entriesToDisplay),
        numSectors,
        participantsToDisplay,
        participants,
        sliceAngle,
        radius,
        displaySize,
        wheelData,
        appearanceActiveTab,
        currentRotation,
        arrowPosition,
        spinDirection
      );
      console.log(currentSegmentIndex, "currentSegmentIndex")
      // Update tracking
      lastSegmentIndexRef.current = currentSegmentIndex;
      lastCycleCountRef.current = cycleCount;
      needsBaseRedrawRef.current = false;
    }

    // Clear main canvas and draw rotated base wheel
    ctx.clearRect(0, 0, displaySize, displaySize);
    ctx.translate(radius, radius);
    ctx.rotate(-currentRotation * (Math.PI / 180));
    ctx.drawImage(baseWheelCanvasRef.current, -radius, -radius, displaySize, displaySize);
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
      let noOfEntries = entriesToDisplay,
        total = Math.max((4 * Math.PI) / noOfEntries, Math.PI / 4),
        startAngle = (-total / 2) * 1.25,
        endAngle = (total / 2) * 1.25;

      let oppositeCenterAngle: number;
      switch (arrowPosition) {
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

      const pattern = ctx.createPattern(brushedMetalImageRef.current, "repeat");
      if (pattern) {
        ctx.lineWidth = lineWidth;
        ctx.strokeStyle = pattern;
        ctx.beginPath();
        ctx.arc(
          0,
          0,
          arcRadius,
          startAngle,
          endAngle
        );
        ctx.stroke();
      }
      ctx.restore();
    }
  }, [
    wheelData,
    wheelSize,
    entriesToDisplay,
    participants,
    numSectors,
    arrowPosition,
    brushedMetalImageRef,
    appendSegment,
    appearanceActiveTab,
    drawBaseWheel,
  ]);

  // Mark base canvas for redraw when participants or wheel data changes
  useEffect(() => {
    needsBaseRedrawRef.current = true;
    lastSegmentIndexRef.current = -1; // Reset segment tracking
    lastCycleCountRef.current = -1; // Reset cycle count tracking
  }, [wheelData, appearanceActiveTab]);

  // Sync rotation for window tracking (don't reset visibleParticipantsRef on rotation)
  useEffect(() => {
    previousRotationForWindowRef.current = rotation;
  }, [rotation]);

  // Initialize visible participants array ONLY when participants or entriesToDisplay actually changes
  // This effect only runs when participants array reference or entriesToDisplay changes
  useEffect(() => {
    const shouldSliceEntries = entriesToDisplay < participants.length;
    if (shouldSliceEntries && participants.length > 0) {
      // Reset visible participants when participants or entriesToDisplay changes
      // Start with first entriesToDisplay participants
      visibleParticipantsRef.current = participants.slice(0, entriesToDisplay);
      // Initialize sliding window indices (reset flag to allow reinitialization)
      indicesInitializedRef.current = false;
      dstIndexRef.current = 0;
      srcIndexRef.current = entriesToDisplay;
      // indicesInitializedRef.current = true;
    } else {
      visibleParticipantsRef.current = participants;
      // Reset indices when not using sliding window
      dstIndexRef.current = 0;
      srcIndexRef.current = 0;
      indicesInitializedRef.current = false;
    }
  }, [participants, entriesToDisplay, spinDirection, wheelSize, logoSize, arrowPosition, selectedRim, selectedLogo, selectedArrow, selectedStand, hideWheelStand, hideWheelLogo, hideWheelRim, hideTitle]);

  // Sync rotationRef with rotation state when not spinning
  useEffect(() => {
    rotationRef.current = rotation;
  }, [rotation]);

  // Redraw wheel when drawWheel function changes or metal image loads (but not during spinning)
  useEffect(() => {
    if (canvasRef.current && !spinning) {
      drawWheel();
    }
  }, [drawWheel, metalImageLoaded, spinning]);

  // Idle spin animation - subtle continuous rotation
  useEffect(() => {
    if (!idleSpinEnabled || spinning || isReplaying || showPopup) return;

    let animationId: number;
    const idleSpeed = 0.3; // Very slow, subtle rotation
    const isClockWise = spinDirection === "clockwise" || spinDirection === "cw";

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
  }, [idleSpinEnabled, spinning, isReplaying, showPopup, drawWheel, spinDirection]);

  // const tickAudioRef = useRef<HTMLAudioElement>(new Audio("/tik.mp3"));
  // const startSpin = () => {
  //   if (spinning) return;
  //   setSpinning(true);

  //   const segmentAngle = 360 / numSectors; // degrees per slice
  //   let lastTickIndex = Math.floor(
  //     (((rotation % 360) + 360) % 360) / segmentAngle
  //   );

  //   // Set the number of full rotations and calculate final rotation
  //   const numFullRotations = Math.random() * 5 + 5; // Between 5 and 10 full rotations
  //   const totalRotation = numFullRotations * 360;
  //   const finalRotation =
  //     (rotation +
  //       (spinDirection === "clockwise" ? -totalRotation : totalRotation)) %
  //     360;

  //   const spinDuration = spinTime * 1000;
  //   const easing = (t: number) => {
  //     // Ease-out cubic
  //     return 1 - Math.pow(1 - t, 3);
  //   };

  //   let startTime: number;
  //   console.log(spinDuration, "spinDuration");

  //   const animate = (time: number) => {
  //     console.log(time, "time");
  //     if (!startTime) startTime = time;
  //     const elapsed = time - startTime;
  //     const t = Math.min(elapsed / spinDuration, 1);
  //     // console.log(t, "tttttt");

  //     const easeT = easing(t);
  //     // console.log(easeT, "easeT");

  //     const currentRotation =
  //       rotation +
  //       (spinDirection === "clockwise" ? -totalRotation : totalRotation) *
  //         easeT;

  //     // play tick when pointer crosses into a new segment
  //     const normalized = ((currentRotation % 360) + 360) % 360;
  //     const currentTickIndex = Math.floor(normalized / segmentAngle);
  //     if (currentTickIndex !== lastTickIndex) {
  //       // crossed a divider
  //       // tickAudioRef.current.currentTime = 0;
  //       // tickAudioRef.current.play().catch(() => {});
  //       lastTickIndex = currentTickIndex;
  //     }

  //     setRotation(currentRotation);

  //     if (elapsed < spinDuration) {
  //       requestAnimationFrame(animate);
  //     } else {
  //       setSpinning(false);
  //       determineWinner(finalRotation);
  //     }
  //   };

  //   requestAnimationFrame(animate);
  //   audioRef.current?.play();
  // };

  // const startSpin = () => {
  //   if (spinning) return;
  //   setSpinning(true);

  //   const segmentAngle = 360 / numSectors;
  //   let lastTickIndex = Math.floor(
  //     (((rotation % 360) + 360) % 360) / segmentAngle
  //   );

  //   // 🔹 Choose rotation range based on speed
  //   let minRot, maxRot;
  //   switch (speed) {
  //     case "slow":
  //       minRot = 5;
  //       maxRot = 7;
  //       break;
  //     case "fast":
  //       minRot = 13;
  //       maxRot = 18;
  //       break;
  //     case "medium":
  //     default:
  //       minRot = 8;
  //       maxRot = 12;
  //       break;
  //   }

  //   // Pick random number of full rotations from range
  //   const numFullRotations = Math.random() * (maxRot - minRot) + minRot;
  //   const totalRotation = numFullRotations * 360;

  //   const finalRotation =
  //     (rotation +
  //       (spinDirection === "clockwise" ? -totalRotation : totalRotation)) %
  //     360;

  //   const spinDuration = spinTime * 1000; // time until stop
  //   const easing = (t: number) => 1 - Math.pow(1 - t, 3); // ease-out cubic

  //   let startTime: number;

  //   const animate = (time: number) => {
  //     if (!startTime) startTime = time;
  //     const elapsed = time - startTime;
  //     const t = Math.min(elapsed / spinDuration, 1);

  //     const easeT = easing(t);

  //     const currentRotation =
  //       rotation +
  //       (spinDirection === "clockwise" ? -totalRotation : totalRotation) *
  //         easeT;

  //     // tick sound check
  //     const normalized = ((currentRotation % 360) + 360) % 360;
  //     const currentTickIndex = Math.floor(normalized / segmentAngle);
  //     if (currentTickIndex !== lastTickIndex) {
  //       // tickAudioRef.current.currentTime = 0;
  //       // tickAudioRef.current.play().catch(() => {});
  //       lastTickIndex = currentTickIndex;
  //     }

  //     setRotation(currentRotation);

  //     if (elapsed < spinDuration) {
  //       requestAnimationFrame(animate);
  //     } else {
  //       setSpinning(false);
  //       determineWinner(finalRotation);
  //     }
  //   };

  //   requestAnimationFrame(animate);
  //   audioRef.current?.play();
  // };

  // Define determineWinner before startSpin since startSpin depends on it
  const determineWinner = useCallback((finalRotation: number) => {
    // Use getIndexAtPointer to ensure consistency with how we calculate segment indices
    const shouldSliceEntries = entriesToDisplay < participants.length;
    let winningSectorIndex: number;

    if (shouldSliceEntries && participants.length > entriesToDisplay) {
      // When using sliding window, find which visible segment the arrow points at
      // Then get the participant from the visibleParticipantsRef array
      let adjustedRotation = finalRotation;
      if (arrowPosition === "6") {
        adjustedRotation += 90;
      } else if (arrowPosition === "9") {
        adjustedRotation += 180;
      } else if (arrowPosition === "12") {
        adjustedRotation += 270;
      }
      const normalizedRotation = ((adjustedRotation % 360) + 360) % 360;
      const sliceAngleDegrees = 360 / entriesToDisplay;
      const visibleSegmentIndex = Math.floor(normalizedRotation / sliceAngleDegrees) % entriesToDisplay;

      // Since we reverse the display array in drawBaseWheel, we need to reverse the index
      // Segment 0 shows the last participant, segment N-1 shows the first participant
      // Note: Spin direction doesn't affect this calculation because segments are at fixed angles
      // regardless of drawing order - the reversal is consistent for both clockwise and counterclockwise
      const reversedIndex = Number(entriesToDisplay) - 1 - visibleSegmentIndex;

      // Get the participant name from the visible participants array using reversed index
      const winnerNameFromVisible = visibleParticipantsRef.current[reversedIndex];
      // Find its index in the full participants array
      winningSectorIndex = participants.indexOf(winnerNameFromVisible);
      if (winningSectorIndex === -1) {
        // Fallback to getIndexAtPointer if not found
        winningSectorIndex = getIndexAtPointer(
          finalRotation,
          arrowPosition,
          shouldSliceEntries,
          entriesToDisplay,
          numSectors,
          participants.length
        );
      }
    } else {
      // For non-sliding window, also need to account for reversed display
      const calculatedIndex = getIndexAtPointer(
        finalRotation,
        arrowPosition,
        shouldSliceEntries,
        entriesToDisplay,
        numSectors,
        participants.length
      );
      // Reverse the index since display is reversed
      winningSectorIndex = participants.length - 1 - calculatedIndex;
    }
    setWinnerIndex(winningSectorIndex);

    // Determine winner name - use current participants array (which may be shuffled)
    // dataref.current is only used when shuffleBeforeSpin was active during the spin
    const winnerName = (dataref.current && dataref.current.length > 0 && dataref.current[winningSectorIndex] !== undefined)
      ? dataref.current[winningSectorIndex]
      : participants[winningSectorIndex];

    setPopupWinner(winnerName);
    setResult((prev: any) => [...prev, winnerName]);

    // Set popup immediately to prevent idle spin glitch
    setShowPopup(true);

    // Restore original participants order if shuffleBeforeSpin was used
    if (shuffleBeforeSpin && originalParticipants.length > 0) {
      setParticipants([...originalParticipants]);
      setOriginalParticipants([]); // Clear the saved order
      // Clear dataref after winner is determined to prevent stale data
      dataref.current = null;
    }

    setTimeout(() => {
      if (
        autoRemoveCheck &&
        participants.length > Number(process.env.NEXT_PUBLIC_MIN_ENTRY || 3)
      ) {
        if (dataref.current && dataref.current[winningSectorIndex]) {
          dataref.current.filter(
            (x: any, index: any) => index !== winningSectorIndex
          );
          setParticipants((prev: any) =>
            prev.filter(
              (x: any, index: any) => x !== dataref.current[winningSectorIndex]
            )
          );
        } else {
          setParticipants((prev: any) =>
            prev.filter((x: any, index: any) => index !== winningSectorIndex)
          );
        }
      }
    }, 500);
    audioRef.current?.pause();
    audioRef.current.currentTime = 0;
  }, [
    numSectors,
    arrowPosition,
    participants,
    entriesToDisplay,
    setWinnerIndex,
    setPopupWinner,
    setResult,
    setShowPopup,
    shuffleBeforeSpin,
    originalParticipants,
    setParticipants,
    setOriginalParticipants,
    autoRemoveCheck,
    dataref,
    audioRef,
  ]);

  const startSpin = useCallback((isReplay = false) => {
    setClickonSpin(false);
    if (spinning) return;
    // Clear previous winner when starting a new spin
    setPopupWinner(null);
    setShowPopup(false);
    // Clear dataref if not replaying and shuffleBeforeSpin is not enabled
    // This prevents stale data from interfering with the new spin
    if (!isReplay && !shuffleBeforeSpin) {
      dataref.current = null;
    }
    setSpinning(true);
    setIsReplaying(isReplay);

    const segmentAngle = 360 / numSectors; // degrees per slice
    let lastTickIndex = Math.floor(
      (((rotation % 360) + 360) % 360) / segmentAngle
    );

    // Use saved data for replay, or generate new data for normal spin
    let spinData;
    if (isReplay && lastSpinData) {
      spinData = lastSpinData;
    } else {
      // Generate new spin data
      const rotationsPerSecond =
        speed === "slow" ? 0.6 : speed === "fast" ? 2.0 : 1.0; // slow / medium / fast

      const spinDuration = spinTime * 1000; // ms

      // use a small random jitter so the result is not deterministic
      const jitter = 0.9 + Math.random() * 0.2; // 0.9..1.1

      // total rotations proportional to time and chosen rps
      const totalRotations = rotationsPerSecond * (spinDuration / 1000) * jitter;
      const totalRotation = totalRotations * 360; // degrees

      // signed rotation depending on direction
      const signedTotalRotation =
        spinDirection === "clockwise" ? -totalRotation : totalRotation;

      // Save the current participants order (which is shuffled if shuffleBeforeSpin was used)
      // When shuffleBeforeSpin is enabled, dataref.current contains the final shuffled order
      const currentParticipantsOrder = shuffleBeforeSpin && dataref.current && dataref.current.length > 0
        ? [...dataref.current]
        : [...participants];

      spinData = {
        startRotation: rotation,
        totalRotation: signedTotalRotation,
        spinDuration,
        jitter,
        timestamp: Date.now(),
        originalParticipants: shuffleBeforeSpin && originalParticipants.length > 0 ? [...originalParticipants] : null,
        shuffledParticipants: shuffleBeforeSpin ? currentParticipantsOrder : null,
      };

      // Save spin data for future replay (only for normal spins, not replays)
      if (!isReplay) {
        setLastSpinData(spinData);
      }
    }

    const easing = (t: number) => {
      // Ease-out cubic
      return 1 - Math.pow(1 - t, 3);
    };

    let startTime: number | null = null;

    const animate = (time: number) => {
      if (startTime === null) startTime = time;
      const elapsed = time - startTime;
      const t = Math.min(elapsed / spinData.spinDuration, 1);

      const easeT = easing(t);

      // Apply easing to the total rotation so velocity tapers to zero
      const currentRotation = spinData.startRotation + spinData.totalRotation * easeT;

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
        determineWinner(finalRotation);
      }
    };

    requestAnimationFrame(animate);
    audioRef.current?.play();
  }, [
    spinning,
    shuffleBeforeSpin,
    rotation,
    numSectors,
    speed,
    spinTime,
    spinDirection,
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
  ]);

  const replaySpin = useCallback(() => {
    if (spinning || !lastSpinData) return;
    // Reset rotation to the starting position of the last spin for accurate replay
    setRotation(lastSpinData.startRotation);

    // Restore original participants order if it was saved
    if (lastSpinData.originalParticipants) {
      setParticipants([...lastSpinData.originalParticipants]);
      setOriginalParticipants([...lastSpinData.originalParticipants]);
    }

    // Restore shuffled participants order for replay if it was saved
    if (lastSpinData.shuffledParticipants && lastSpinData.shuffledParticipants.length > 0) {
      dataref.current = [...lastSpinData.shuffledParticipants];
      setParticipants([...lastSpinData.shuffledParticipants]);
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
  }, [spinning, lastSpinData, setRotation, setParticipants, startSpin]);

  const changeSpinDirection = useCallback(() => {
    setSpinDirection(
      spinDirection === "clockwise" ? "counterclockwise" : "clockwise"
    );
  }, [spinDirection, setSpinDirection]);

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
    if (shuffleBeforeSpin && !isReplaying) {
      // Save original participants order before shuffling
      setOriginalParticipants([...participants]);
      setShuffled(true);
    } else {
      startSpin();
    }
  }, [participants, spinning, shuffled, shuffleBeforeSpin, isReplaying, startSpin, setClickonSpin, setOriginalParticipants, setShuffled]);

  const handleControlBarSpin = useCallback(() => {
    setClickonSpin(true);
    if (shuffleBeforeSpin && !isReplaying) {
      // Save original participants order before shuffling
      setOriginalParticipants([...participants]);
      setShuffled(true);
    } else {
      startSpin();
    }
  }, [shuffleBeforeSpin, isReplaying, startSpin, setClickonSpin, setOriginalParticipants, setShuffled, participants]);

  const handleShuffleClick = useCallback(() => {
    setShuffled(true);
  }, [setShuffled]);

  useEffect(() => {
    audioRef2.current = new Audio(music2);
  }, [music2]);
  useEffect(() => {
    audioRef.current = new Audio(music);
  }, [music]);
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);
  useEffect(() => {
    if (audioRef2.current) {
      audioRef2.current.volume = volume2 / 100;
    }
  }, [volume2]);
  useEffect(() => {
    if (showPopup && music2) {
      audioRef2.current.play();
    } else {
      audioRef2.current?.pause();
      audioRef2.current.currentTime = 0;
    }
    // if (showPopup) {
    //   const timer = setTimeout(() => setShowPopup(false), 5000);
    //   return () => clearTimeout(timer);
    // }
  }, [showPopup]);

  const canvasSize = useMemo(() => {
    const size = wheelSizes[wheelSize as keyof typeof wheelSizes] || wheelSizes.normal;
    return {
      width: `${size}px`,
      height: `${size}px`,
    };
  }, [wheelSize]);


  return (
    <>
      {/* <div className="mb-20 text-center">
        <button
          className="bg-white p-2 rounded-lg w-[150px]"
          onClick={changeSpinDirection}
          disabled={participants.length === 0 || spinning}
        >
          {capitalize(spinDirection)}
        </button>
        <button
          className="bg-white p-2 rounded-lg ml-2 w-[150px]"
          onClick={startSpin}
          disabled={participants.length === 0 || spinning}
        >
          Spin
        </button>
      </div> */}
      <div ref={wheelContainerRef} className="wheel-container-wrapper h-full ">
        {/* {showPopup && popupWinner && ( */}
        <Dialog
          open={showPopup}
          onClose={handleClosePopup}
          title={hideTitle ? "" : displayMessageAfterSpin}
          width="w-[500px]"
        >
          {showPopup && popupWinner && <Confetti />}
          <div className="flex flex-col items-center gap-4">
            <h3 className="text-2xl">{capitalize(popupWinner || "")}</h3>
          </div>
          <div className="flex gap-2 justify-end mt-10">
            <button
              className="bg-secondary/80 cursor-pointer text-white px-4 py-2 rounded-2xl"
              onClick={handleClosePopup}
            >
              {t("close")}
            </button>
            {lastSpinData && (
              <button
                className="bg-orange-500 text-white px-4 py-2 rounded-2xl flex items-center gap-2 hover:bg-orange-600 transition"
                onClick={handleReplayClick}
              >
                <FaRedo className="text-sm" />
                {t("replay")}
              </button>
            )}
            {!autoRemoveCheck &&
              participants.length >
              Number(process.env.NEXT_PUBLIC_MIN_ENTRY || 3) && (
                <button
                  className="bg-primary text-white px-4 py-2 rounded-2xl"
                  onClick={() => removeWinner()}
                >
                  {t("removeWinner")}
                </button>
              )}
          </div>
        </Dialog>
        {/* )} */}
        <div
          className={`flex items-start scale-80 my-4 justify-center wheel-container h-full`}
        // style={{
        //   height: `${(wheelSizes[wheelSize as keyof typeof wheelSizes] || wheelSizes.normal) + 200}px`
        // }}
        >

          <div
            className="relative cursor-pointer"
            onClick={handleWheelClick}
          >
            {/* 3D Wheel Background */}
            {appearanceActiveTab === "3D Wheel" && threeDWheelSelect && (
              <ThreeDWheelBackground
                threeDWheelSelect={threeDWheelSelect}
                wheelSize={wheelSize}
              />
            )}

            <canvas
              ref={canvasRef}
              className="z-20 relative pointer-events-none"
              width={wheelSizes[wheelSize as keyof typeof wheelSizes] || wheelSizes.normal}
              height={wheelSizes[wheelSize as keyof typeof wheelSizes] || wheelSizes.normal}
              style={{
                borderRadius: "50%",
                imageRendering: "-webkit-optimize-contrast"
              }}
            />
            <ThreeDWheelStand
              appearanceActiveTab={appearanceActiveTab}
              threeDWheelSelect={threeDWheelSelect}
              premiumWheelSelect={premiumWheelSelect}
              selectedStand={selectedStand}
              wheelSize={wheelSize}
              hideWheelStand={hideWheelStand}
            />

            <ThreeDWheelArrow
              appearanceActiveTab={appearanceActiveTab}
              threeDWheelSelect={threeDWheelSelect}
              basicWheelArrowSelection={basicWheelArrowSelection}
              selectedArrow={selectedArrow}
              arrowPosition={arrowPosition}
              wheelSize={wheelSize}
            />

            <div className="w-full flex justify-center items-center h-full absolute z-50 top-0 pointer-events-none">
              <Image
                src={
                  hideWheelLogo
                    ? "/wheel/basic-logo.svg"
                    : appearanceActiveTab === "basicWheel"
                      ? "/wheel/basic-logo.svg"
                      : appearanceActiveTab === "3D Wheel" && threeDWheelSelect
                        ? `/wheel/3d/${threeDWheelSelect}/logo.webp`
                        : `/wheel/premium/${selectedLogo}`
                }
                width={logoSize === "1x" ? 60 : logoSize === "2x" ? 120 : 180}
                height={logoSize === "1x" ? 60 : logoSize === "2x" ? 120 : 180}
                alt="center"
              />
            </div>
            {shuffled && (
              <div className="w-full flex justify-center items-center h-full absolute z-50 top-0">
                <CountdownRing
                  shuffled={shuffled}
                  dataref={dataref}
                  setShuffled={setShuffled}
                  start={shuffleTime + 1}
                  participants={participants}
                  setParticipants={setParticipants}
                  shuffleBeforeSpin={shuffleBeforeSpin}
                  finishShuffle={() => {
                    if (shuffleBeforeSpin && clickonSpin && !isReplaying) {
                      startSpin();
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
            {appearanceActiveTab !== "basicWheel" && !hideWheelRim && (() => {
              const currentWheelSize = wheelSizes[wheelSize as keyof typeof wheelSizes] || wheelSizes.normal;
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
                    height: `${frameSize}px`
                  }}
                >
                  <Image
                    src={
                      appearanceActiveTab === "3D Wheel" && threeDWheelSelect
                        ? `/wheel/3d/${threeDWheelSelect}/frame.webp`
                        : `/wheel/premium/${selectedRim}`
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

            {appearanceActiveTab !== "basicWheel" && (() => {
              const currentWheelSize = wheelSizes[wheelSize as keyof typeof wheelSizes] || wheelSizes.normal;
              // Calculate proportional border width (4.8% of wheel size, matching 24px for 500px normal size)
              const borderWidth = currentWheelSize * 0.048;

              return (
                <div
                  className="w-full h-full absolute top-0 rounded-full z-30 border-[#0000004d]"
                  style={{
                    borderWidth: `${borderWidth}px`
                  }}
                ></div>
              );
            })()}

            {/* <div>
            <Image
              src="/pot/pot.png"
              width={300}
              height={200}
              alt="pot"
              className="absolute w-[200px] h-[200px] z-[55] left-[-22px] bottom-[82px] rotate-[50deg]"
            />
          </div>
          <div className="absolute z-[55] left-[45px] bottom-[166px] rotate-[50deg]">
            <video width={250} height={250} autoPlay loop muted playsInline>
              <source
                src="/pot/coins-ezgif.com-gif-to-webm-converter.webm"
                type="video/webm"
              />
            </video>
          </div> */}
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

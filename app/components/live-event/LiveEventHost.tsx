"use client";

import { motion } from "framer-motion";
import { useRouter, useParams } from "next/navigation";
import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  FaEdit,
  FaTrash,
  FaPlay,
  FaStop,
  FaUserCog,
  FaBars,
  FaTimes,
  FaPause,
  FaCheckCircle,
  FaMicrophone,
  FaMicrophoneSlash,
  FaVideo,
  FaVideoSlash,
  FaCamera,
  FaCameraRetro,
  FaUsers,
} from "react-icons/fa";
import { toast } from "react-toastify";
import { apiService } from "../../lib/apiService";
import LiveEventCommon, { LiveEvent } from "./LiveEventCommon";
import { useAppSelector } from "../../store/hooks";
import Dialog from "../Dialog";
import dynamic from "next/dynamic";
import {
  Room,
  LocalVideoTrack,
  RemoteVideoTrack,
  LocalAudioTrack,
  Track,
  RoomEvent,
  RemoteParticipant,
} from "livekit-client";
import {
  createScreenShareTrack,
  createCameraVideoTrack,
  createAudioTrack,
  createLiveKitRoom,
  publishScreenShareTrack,
  publishScreenShareAudioTrack,
  publishCameraVideoTrack,
  publishAudioTrack,
  cleanupLiveKitRoom,
} from "../../lib/livekitStreamUtils";

// Dynamically import WheelComponent to avoid SSR issues
const WheelComponent = dynamic(
  () =>
    import("../WheelComponent").then((mod) => ({
      default: mod.WheelComponent,
    })),
  {
    ssr: false,
  },
);

interface LiveEventHostProps {
  event: LiveEvent;
  copied: boolean;
  onCopyLink: () => void;
  onEventUpdate?: () => void;
  userId?: string;
  handleUpdateEvent?: (data: any) => void;
}

export default function LiveEventHost({
  event,
  copied,
  onCopyLink,
  onEventUpdate,
  userId,
  handleUpdateEvent,
}: LiveEventHostProps) {
  const router = useRouter();
  const params = useParams();
  const t = useTranslations();
  const token = useAppSelector((state) => state.auth.token);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isStartingStream, setIsStartingStream] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isSharingPaused, setIsSharingPaused] = useState(false);
  const [isEndingStream, setIsEndingStream] = useState(false);
  const [isStreamSetupDialogOpen, setIsStreamSetupDialogOpen] = useState(false);
  const [isEndStreamDialogOpen, setIsEndStreamDialogOpen] = useState(false);

  // Set auth token in apiService when token changes
  useEffect(() => {
    if (token) {
      apiService.setAuthToken(token);
    } else {
      apiService.clearAuthToken();
    }
  }, [token]);

  // LiveKit streaming refs
  const liveKitRoomRef = useRef<Room | null>(null);
  const screenTrackRef = useRef<LocalVideoTrack | null>(null); // Screen share video track
  const screenAudioTrackRef = useRef<LocalAudioTrack | null>(null); // Screen share audio track
  const cameraTrackRef = useRef<LocalVideoTrack | null>(null); // Camera video track
  const audioTrackRef = useRef<LocalAudioTrack | null>(null); // Microphone audio track
  const isStreamingRef = useRef(false);
  const initialStatusRef = useRef<string | undefined>(
    event.status?.toLowerCase(),
  );
  const eventRef = useRef<LiveEvent>(event);

  // Mute states
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [isCameraEnabled, setIsCameraEnabled] = useState(false);

  // Participant count
  const [participantCount, setParticipantCount] = useState(1); // Start with 1 (host)

  const handleEdit = () => {
    // Navigate to edit page or open edit modal
    router.push(`/${params?.locale || "en"}/live-event/${event.id}/edit`);
  };

  const handleDelete = async () => {
    if (!confirm(t("confirmDeleteEvent"))) {
      return;
    }

    setIsDeleting(true);
    try {
      await apiService.delete(`/live-events/${event.id}`);
      toast.success(t("eventDeletedSuccessfully"));
      router.push(`/${params?.locale || "en"}/live`);
    } catch (error: any) {
      console.error("Delete event error:", error);
      toast.error(
        error.message || error.data?.message || t("failedToDeleteEvent"),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStartEvent = async () => {
    setIsUpdatingStatus(true);
    try {
      await apiService.patch(`/live-events/${event.id}/status`, {
        status: "live",
      });
      toast.success(t("eventStartedSuccessfully"));
      onEventUpdate?.();
    } catch (error: any) {
      console.error("Start event error:", error);
      toast.error(
        error.message || error.data?.message || t("failedToStartEvent"),
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleEndEvent = async () => {
    if (!confirm(t("confirmEndEvent"))) {
      return;
    }

    setIsUpdatingStatus(true);
    try {
      await apiService.patch(`/live-events/${event.id}/status`, {
        status: "ended",
      });
      toast.success(t("eventEndedSuccessfully"));
      onEventUpdate?.();
    } catch (error: any) {
      console.error("End event error:", error);
      toast.error(
        error.message || error.data?.message || t("failedToEndEvent"),
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleManageParticipants = () => {
    // Navigate to participants management page
    router.push(
      `/${params?.locale || "en"}/live-event/${event.id}/participants`,
    );
  };

  const handleStartStreamClick = () => {
    if (isStreamingRef.current) {
      return;
    }
    // Open the setup dialog first
    setIsStreamSetupDialogOpen(true);
  };

  const handleConfirmStreamSetup = async () => {
    setIsStreamSetupDialogOpen(false);
    // Now start the actual stream
    await handleStartStream();
  };

  const handleStartStream = async () => {
    if (isStreamingRef.current) {
      return;
    }

    setIsStartingStream(true);
    try {
      let res: any = event;

      if (event.status?.toLowerCase() === "upcoming") {
        // First, call the API to start the live room
        res = await apiService.post(`/live-rooms/${event.id}/start`);
        if (res?.success || res?.data) {
          res = res?.data;
          handleUpdateEvent?.(res);
        } else {
          throw new Error(res?.message || "Failed to start live room");
        }
      }
      toast.success(t("liveRoomStarted"));

      const livekitUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL;
      const livekitToken = res?.livekitToken || event?.livekitToken;
      const livekitRoomName = res?.livekitRoomName || event?.livekitRoomName;

      if (!livekitUrl || !livekitToken || !livekitRoomName) {
        toast.error("LiveKit configuration missing. Streaming disabled.");
        setIsStartingStream(false);
        return;
      }

      // Clean up any existing connection first
      if (liveKitRoomRef.current) {
        try {
          const tracksToCleanup = [];
          if (screenTrackRef.current)
            tracksToCleanup.push(screenTrackRef.current);
          if (screenAudioTrackRef.current)
            tracksToCleanup.push(screenAudioTrackRef.current);
          if (cameraTrackRef.current)
            tracksToCleanup.push(cameraTrackRef.current);
          if (audioTrackRef.current)
            tracksToCleanup.push(audioTrackRef.current);

          await cleanupLiveKitRoom(liveKitRoomRef.current, tracksToCleanup);
        } catch (e) {
          console.error("Error cleaning up existing room:", e);
        }
        liveKitRoomRef.current = null;
        screenTrackRef.current = null;
        screenAudioTrackRef.current = null;
        cameraTrackRef.current = null;
        audioTrackRef.current = null;
      }

      isStreamingRef.current = true;

      // PUBLISH: Create LiveKit room and connect first
      const room = await createLiveKitRoom({
        url: livekitUrl,
        token: livekitToken,
        roomName: livekitRoomName,
      });
      liveKitRoomRef.current = room;

      // CAPTURE: Create screen share track (will prompt user to select what to share)
      // This now returns both video and audio tracks from the shared tab
      const { videoTrack: screenTrack, audioTrack: screenAudioTrack } =
        await createScreenShareTrack();

      // PUBLISH: Publish screen share video track
      await publishScreenShareTrack(room, screenTrack);
      screenTrackRef.current = screenTrack;

      // PUBLISH: Publish screen share audio track (tab audio) if available
      if (screenAudioTrack) {
        try {
          await publishScreenShareAudioTrack(room, screenAudioTrack);
          screenAudioTrackRef.current = screenAudioTrack;
          console.log("Screen share audio track published successfully");
        } catch (screenAudioError: any) {
          console.warn(
            "Failed to publish screen share audio track:",
            screenAudioError,
          );
          // Don't fail the entire stream if screen share audio fails
        }
      }

      // CAPTURE & PUBLISH: Create and publish microphone audio track (optional, separate from tab audio)
      try {
        const audioTrack = await createAudioTrack();
        await publishAudioTrack(room, audioTrack);
        audioTrackRef.current = audioTrack;
        setIsAudioMuted(audioTrack.isMuted);
      } catch (audioError: any) {
        console.warn(
          "Failed to create/publish microphone audio track:",
          audioError,
        );
        // Don't fail the entire stream if microphone audio fails
        toast.warn(
          t("microphoneNotAvailable") ||
            "Microphone not available. Tab audio will still work if available.",
        );
      }

      // Sync video mute state (screen share)
      setIsVideoMuted(screenTrack.isMuted);
      setIsStreaming(true);
      setIsSharingPaused(false); // Reset pause state when starting stream
      setIsCameraEnabled(false); // Camera is off by default
      toast.success(t("liveStreamingStarted"));
    } catch (error: any) {
      console.error("Streaming error:", error);
      const errorMessage =
        error.message || error.data?.message || "Failed to start streaming";
      toast.error(errorMessage);
      isStreamingRef.current = false;
      setIsStreaming(false);

      // Cleanup on error
      const tracksToCleanup = [];
      if (screenTrackRef.current) tracksToCleanup.push(screenTrackRef.current);
      if (screenAudioTrackRef.current)
        tracksToCleanup.push(screenAudioTrackRef.current);
      if (cameraTrackRef.current) tracksToCleanup.push(cameraTrackRef.current);
      if (audioTrackRef.current) tracksToCleanup.push(audioTrackRef.current);

      await cleanupLiveKitRoom(liveKitRoomRef.current, tracksToCleanup);
      liveKitRoomRef.current = null;
      screenTrackRef.current = null;
      screenAudioTrackRef.current = null;
      cameraTrackRef.current = null;
      audioTrackRef.current = null;
    } finally {
      setIsStartingStream(false);
    }
  };

  const handlePauseSharing = async () => {
    if (!screenTrackRef.current) {
      return;
    }

    try {
      // Mute the screen share track to pause sharing
      await screenTrackRef.current.mute();
      setIsSharingPaused(true);
      toast.success(t("sharingPaused"));
    } catch (error: any) {
      console.error("Pause sharing error:", error);
      toast.error(error.message || t("failedToPauseSharing"));
    }
  };

  const handleResumeSharing = async () => {
    if (!screenTrackRef.current) {
      return;
    }

    try {
      // Unmute the screen share track to resume sharing
      await screenTrackRef.current.unmute();
      setIsSharingPaused(false);
      toast.success(t("sharingResumed"));
    } catch (error: any) {
      console.error("Resume sharing error:", error);
      toast.error(error.message || t("failedToResumeSharing"));
    }
  };

  const handleToggleCamera = async () => {
    if (!liveKitRoomRef.current) {
      toast.error(t("roomNotConnected") || "Room not connected");
      return;
    }

    try {
      const room = liveKitRoomRef.current;

      if (isCameraEnabled && cameraTrackRef.current) {
        // Disable camera: unpublish and stop the track
        try {
          await room.localParticipant.unpublishTrack(cameraTrackRef.current);
          cameraTrackRef.current.stop();
          cameraTrackRef.current = null;
          setIsCameraEnabled(false);
          toast.success(t("cameraDisabled") || "Camera disabled");
        } catch (error: any) {
          console.error("Error disabling camera:", error);
          toast.error(
            error.message ||
              t("failedToDisableCamera") ||
              "Failed to disable camera",
          );
        }
      } else {
        // Enable camera: create and publish camera track
        try {
          const cameraTrack = await createCameraVideoTrack();
          await publishCameraVideoTrack(room, cameraTrack);
          cameraTrackRef.current = cameraTrack;
          setIsCameraEnabled(true);
          toast.success(t("cameraEnabled") || "Camera enabled");
        } catch (error: any) {
          console.error("Error enabling camera:", error);
          toast.error(
            error.message ||
              t("failedToEnableCamera") ||
              "Failed to enable camera",
          );
        }
      }
    } catch (error: any) {
      console.error("Toggle camera error:", error);
      toast.error(
        error.message || t("failedToToggleCamera") || "Failed to toggle camera",
      );
    }
  };

  const handleToggleAudioMute = async () => {
    if (!liveKitRoomRef.current) {
      toast.info(t("noAudioTrack") || "No audio track available");
      return;
    }

    try {
      // Check if there's an audio track in the room
      const room = liveKitRoomRef.current;
      const audioPublication = Array.from(
        room.localParticipant.audioTrackPublications.values(),
      )[0];

      // Update ref if we find an audio track
      if (audioPublication && audioPublication.track) {
        const audioTrack = audioPublication.track as LocalAudioTrack;
        audioTrackRef.current = audioTrack;

        if (audioTrack.isMuted) {
          await audioTrack.unmute();
          setIsAudioMuted(false);
          toast.success(t("audioUnmuted") || "Audio unmuted");
        } else {
          await audioTrack.mute();
          setIsAudioMuted(true);
          toast.success(t("audioMuted") || "Audio muted");
        }
      } else {
        // Try to find audio track from ref
        if (audioTrackRef.current) {
          const audioTrack = audioTrackRef.current;
          if (audioTrack.isMuted) {
            await audioTrack.unmute();
            setIsAudioMuted(false);
            toast.success(t("audioUnmuted") || "Audio unmuted");
          } else {
            await audioTrack.mute();
            setIsAudioMuted(true);
            toast.success(t("audioMuted") || "Audio muted");
          }
        } else {
          toast.info(t("noAudioTrack") || "No audio track available");
        }
      }
    } catch (error: any) {
      console.error("Toggle audio mute error:", error);
      toast.error(
        error.message || t("failedToToggleAudio") || "Failed to toggle audio",
      );
    }
  };

  const handleEndStreamClick = () => {
    setIsEndStreamDialogOpen(true);
  };

  const handleConfirmEndStream = async () => {
    setIsEndStreamDialogOpen(false);
    await handleEndStream();
  };

  const handleEndStream = async () => {
    setIsEndingStream(true);
    try {
      // Call API to end the live room
      await apiService.post(`/live-rooms/${event.id}/end`);

      isStreamingRef.current = false;
      setIsStreaming(false);
      setIsSharingPaused(false); // Reset pause state
      setIsAudioMuted(false);
      setIsVideoMuted(false);
      setIsCameraEnabled(false);

      // Clean up LiveKit room and tracks
      const tracksToCleanup = [];
      if (screenTrackRef.current) tracksToCleanup.push(screenTrackRef.current);
      if (screenAudioTrackRef.current)
        tracksToCleanup.push(screenAudioTrackRef.current);
      if (cameraTrackRef.current) tracksToCleanup.push(cameraTrackRef.current);
      if (audioTrackRef.current) tracksToCleanup.push(audioTrackRef.current);

      await cleanupLiveKitRoom(liveKitRoomRef.current, tracksToCleanup);

      liveKitRoomRef.current = null;
      screenTrackRef.current = null;
      screenAudioTrackRef.current = null;
      cameraTrackRef.current = null;
      audioTrackRef.current = null;

      toast.success(t("streamEndedSuccessfully"));

      // Redirect to live page
      const locale = params?.locale || "en";
      router.push(`/${locale}/live`);
    } catch (error: any) {
      console.error("End stream error:", error);
      toast.error(
        error.message ||
          error.data?.message ||
          "Failed to end stream. Please try again.",
      );
    } finally {
      setIsEndingStream(false);
    }
  };

  // Sync mute states with track states
  useEffect(() => {
    if (!isStreaming) return;

    const syncMuteStates = () => {
      if (screenTrackRef.current) {
        // Only sync video mute state, not sharing paused state
        // Video mute and pause/resume sharing are separate controls
        setIsVideoMuted(screenTrackRef.current.isMuted);
      }
      if (audioTrackRef.current) {
        setIsAudioMuted(audioTrackRef.current.isMuted);
      }
    };

    // Sync immediately
    syncMuteStates();

    // Set up interval to sync periodically
    const interval = setInterval(syncMuteStates, 1000);

    return () => clearInterval(interval);
  }, [isStreaming]);

  // Track participant count from LiveKit room
  useEffect(() => {
    if (!liveKitRoomRef.current || !isStreaming) {
      setParticipantCount(1); // Reset to 1 (host only) when not streaming
      return;
    }

    const room = liveKitRoomRef.current;

    const updateParticipantCount = () => {
      // Total participants = remote participants + 1 (local host)
      const count = room.remoteParticipants.size + 1;
      setParticipantCount(count);
    };

    // Set initial count
    updateParticipantCount();

    // Listen to participant connection/disconnection events
    const handleParticipantConnected = (participant: RemoteParticipant) => {
      console.log("Participant connected:", participant.identity);
      updateParticipantCount();
    };

    const handleParticipantDisconnected = (participant: RemoteParticipant) => {
      console.log("Participant disconnected:", participant.identity);
      updateParticipantCount();
    };

    room.on(RoomEvent.ParticipantConnected, handleParticipantConnected);
    room.on(RoomEvent.ParticipantDisconnected, handleParticipantDisconnected);

    return () => {
      room.off(RoomEvent.ParticipantConnected, handleParticipantConnected);
      room.off(
        RoomEvent.ParticipantDisconnected,
        handleParticipantDisconnected,
      );
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStreaming]);

  // Auto-start streaming only if event status is "live" on initial mount (not on transition from upcoming → live)
  useEffect(() => {
    const currentStatus = event.status?.toLowerCase();
    const initialStatus = initialStatusRef.current;

    // Only auto-start if the event was already live when this component first mounted.
    // This avoids a double call when the host clicks "Confirm & Start" (which changes
    // status from upcoming → live while the component is already mounted).
    const shouldAutoStart =
      initialStatus === "live" && currentStatus === "live";

    if (shouldAutoStart && !isStreamingRef.current) {
      // Auto-start streaming when event status is "live"
      handleStartStream();
    }

    // Cleanup function: Stop streaming when component unmounts
    return () => {
      const cleanup = async () => {
        isStreamingRef.current = false;
        setIsStreaming(false);

        // Clean up LiveKit room and tracks
        const tracksToCleanup = [];
        if (screenTrackRef.current)
          tracksToCleanup.push(screenTrackRef.current);
        if (screenAudioTrackRef.current)
          tracksToCleanup.push(screenAudioTrackRef.current);
        if (cameraTrackRef.current)
          tracksToCleanup.push(cameraTrackRef.current);
        if (audioTrackRef.current) tracksToCleanup.push(audioTrackRef.current);

        await cleanupLiveKitRoom(liveKitRoomRef.current, tracksToCleanup);

        liveKitRoomRef.current = null;
        screenTrackRef.current = null;
        screenAudioTrackRef.current = null;
        cameraTrackRef.current = null;
        audioTrackRef.current = null;
      };
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.status]);

  // Keep eventRef in sync with the latest event
  useEffect(() => {
    eventRef.current = event;
  }, [event]);

  const handleUpdateWheelSettings = useCallback(
    (data: any) => {
      // Use eventRef.current to always get the latest event, not a stale closure
      handleUpdateEvent?.({
        ...eventRef.current,
        wheelSettings: data,
      });
    },
    [handleUpdateEvent],
  );

  return (
    <>
      {/* Participant count badge - top right */}
      {isStreaming && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-4 right-4 z-50 bg-white/90 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg border-2 border-primary/20 flex items-center gap-2"
        >
          <FaUsers className="text-primary text-sm" />
          <span className="text-sm font-semibold text-gray-800">
            {participantCount}{" "}
            {participantCount === 1
              ? t("participant") || "Participant"
              : t("participants") || "Participants"}
          </span>
        </motion.div>
      )}

      {/* Toggle button - always visible */}
      <motion.button
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsPanelOpen(!isPanelOpen)}
        className="fixed top-20 right-4 z-50 bg-primary text-white p-3 rounded-full shadow-2xl hover:bg-primary/90 transition-colors duration-200 flex items-center justify-center"
        aria-label="Toggle stream controls"
      >
        {isPanelOpen ? <FaTimes /> : <FaBars />}
      </motion.button>

      {/* Floating control panel - slides in from right */}
      {isPanelOpen && (
        <motion.div
          initial={{ opacity: 0, x: 300 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 300 }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
          className="fixed top-20 right-16 z-50 bg-white rounded-2xl shadow-2xl border-2 border-gray-200 p-4 min-w-[200px]"
        >
          <div className="flex items-center justify-between gap-2 mb-3 pb-3 border-b border-gray-200">
            <div className="flex items-center gap-2">
              {isStreaming ? (
                <>
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-semibold text-gray-800">
                    {t("liveStreaming")}
                  </span>
                </>
              ) : (
                <span className="text-sm font-semibold text-gray-800">
                  {t("streamControls")}
                </span>
              )}
            </div>
            <button
              onClick={() => setIsPanelOpen(false)}
              className="text-gray-500 hover:text-gray-700 transition-colors"
              aria-label={t("closePanel")}
            >
              <FaTimes className="text-sm" />
            </button>
          </div>
          <div className="space-y-2">
            {!isStreaming ? (
              <button
                onClick={handleStartStreamClick}
                disabled={isStartingStream}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-green-500 text-white font-semibold hover:bg-green-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                <FaPlay className="text-xs" />
                <span>
                  {isStartingStream ? t("starting") : t("startStream")}
                </span>
              </button>
            ) : (
              <>
                {/* Audio Mute/Unmute Button */}
                <button
                  onClick={handleToggleAudioMute}
                  className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold transition-colors duration-200 text-sm ${
                    isAudioMuted
                      ? "bg-gray-500 text-white hover:bg-gray-600"
                      : "bg-green-500 text-white hover:bg-green-600"
                  }`}
                >
                  {isAudioMuted ? (
                    <>
                      <FaMicrophoneSlash className="text-xs" />
                      <span>{t("unmuteAudio") || "Unmute Audio"}</span>
                    </>
                  ) : (
                    <>
                      <FaMicrophone className="text-xs" />
                      <span>{t("muteAudio") || "Mute Audio"}</span>
                    </>
                  )}
                </button>

                {/* Camera Toggle Button */}
                <button
                  onClick={handleToggleCamera}
                  className={`w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold transition-colors duration-200 text-sm ${
                    isCameraEnabled
                      ? "bg-purple-500 text-white hover:bg-purple-600"
                      : "bg-gray-400 text-white hover:bg-gray-500"
                  }`}
                >
                  {isCameraEnabled ? (
                    <>
                      <FaCamera className="text-xs" />
                      <span>{t("disableCamera") || "Disable Camera"}</span>
                    </>
                  ) : (
                    <>
                      <FaCameraRetro className="text-xs" />
                      <span>{t("enableCamera") || "Enable Camera"}</span>
                    </>
                  )}
                </button>

                {/* Pause/Resume Sharing Button */}
                {isSharingPaused ? (
                  <button
                    onClick={handleResumeSharing}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-500 text-white font-semibold hover:bg-blue-600 transition-colors duration-200 text-sm"
                  >
                    <FaPlay className="text-xs" />
                    <span>{t("resumeSharing")}</span>
                  </button>
                ) : (
                  <button
                    onClick={handlePauseSharing}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-yellow-500 text-white font-semibold hover:bg-yellow-600 transition-colors duration-200 text-sm"
                  >
                    <FaPause className="text-xs" />
                    <span>{t("pauseSharing")}</span>
                  </button>
                )}

                {/* End Stream Button */}
                <button
                  onClick={handleEndStreamClick}
                  disabled={isEndingStream}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-red-500 text-white font-semibold hover:bg-red-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  <FaStop />
                  <span>{isEndingStream ? t("ending") : t("endStream")}</span>
                </button>
              </>
            )}
          </div>
        </motion.div>
      )}

      {/* Stream Setup Dialog */}
      <Dialog
        open={isStreamSetupDialogOpen}
        onClose={() => setIsStreamSetupDialogOpen(false)}
        title={t("streamSetupSteps")}
        width="max-w-2xl"
      >
        <div className="space-y-6">
          <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-lg">
            <p className="text-sm text-blue-800 font-medium">
              {t("streamSetupDescription")}
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-semibold">
                1
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-800 mb-1">
                  {t("step1Title")}
                </h4>
                <p className="text-sm text-gray-600">{t("step1Description")}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-semibold">
                2
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-800 mb-1">
                  {t("step2Title")}
                </h4>
                <p className="text-sm text-gray-600">{t("step2Description")}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-semibold">
                3
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-800 mb-1">
                  {t("step3Title")}
                </h4>
                <p className="text-sm text-gray-600">{t("step3Description")}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-semibold">
                4
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-800 mb-1">
                  {t("step4Title")}
                </h4>
                <p className="text-sm text-gray-600">{t("step4Description")}</p>
              </div>
            </div>
          </div>

          <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded-r-lg mt-6">
            <p className="text-sm text-yellow-800 font-medium">
              {t("streamSetupNote")}
            </p>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={() => setIsStreamSetupDialogOpen(false)}
              className="flex-1 px-6 py-3 rounded-lg bg-gray-200 text-gray-700 font-semibold hover:bg-gray-300 transition-colors duration-200"
            >
              {t("cancel")}
            </button>
            <button
              onClick={handleConfirmStreamSetup}
              className="flex-1 px-6 py-3 rounded-lg bg-primary text-white font-semibold hover:bg-primary/90 transition-colors duration-200 flex items-center justify-center gap-2"
            >
              <FaCheckCircle />
              <span>{t("confirmAndStart")}</span>
            </button>
          </div>
        </div>
      </Dialog>

      {/* End Stream Confirmation Dialog */}
      <Dialog
        open={isEndStreamDialogOpen}
        onClose={() => setIsEndStreamDialogOpen(false)}
        title={t("endStreamConfirmation")}
        width="max-w-lg"
      >
        <div className="space-y-6">
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <svg
                  className="w-6 h-6 text-red-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-red-800 mb-1">
                  {t("endStreamWarning")}
                </h4>
                <p className="text-sm text-red-700">
                  {t("endStreamWarningMessage")}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <FaStop className="text-red-500 mt-1 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-800">
                  {t("endStreamAction1")}
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  {t("endStreamAction1Description")}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <FaStop className="text-red-500 mt-1 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-800">
                  {t("endStreamAction2")}
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  {t("endStreamAction2Description")}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <FaStop className="text-red-500 mt-1 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-800">
                  {t("endStreamAction3")}
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  {t("endStreamAction3Description")}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg">
            <p className="text-sm text-gray-700">
              <span className="font-semibold">{t("note")}:</span>{" "}
              {t("endStreamNote")}
            </p>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={() => setIsEndStreamDialogOpen(false)}
              className="flex-1 px-6 py-3 rounded-lg bg-gray-200 text-gray-700 font-semibold hover:bg-gray-300 transition-colors duration-200"
            >
              {t("cancel")}
            </button>
            <button
              onClick={handleConfirmEndStream}
              disabled={isEndingStream}
              className="flex-1 px-6 py-3 rounded-lg bg-red-500 text-white font-semibold hover:bg-red-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <FaStop />
              <span>
                {isEndingStream ? t("ending") : t("confirmEndStream")}
              </span>
            </button>
          </div>
        </div>
      </Dialog>

      {/* Stream root container - wheel will be rendered here for capture */}
      {/* {event.status?.toLowerCase() === "live" && ( */}
      <div
        id="stream-root"
        className="relative z-20 w-full flex justify-center items-center mb-6"
        style={{ minHeight: "400px" }}
      >
        <WheelComponent
          className="w-full"
          showCustomizeButton={true}
          isLiveEvent={true}
          eventData={event?.wheelSettings}
          eventId={event?.id}
          handleUpdateWheelSettings={handleUpdateWheelSettings}
        />
      </div>
      {/* )} */}
      {false && (
        <LiveEventCommon event={event} copied={copied} onCopyLink={onCopyLink}>
          {/* Host-only actions */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.4 }}
            className="space-y-4 mb-6"
          >
            <div className="p-4 bg-yellow-50 border-2 border-yellow-200 rounded-2xl">
              <p className="text-sm font-semibold text-yellow-800 mb-3">
                {t("hostControls")}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleEdit}
                  className="flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-blue-500 text-white font-semibold hover:bg-blue-600 transition-colors duration-200"
                >
                  <FaEdit />
                  <span>{t("editEvent")}</span>
                </button>
                <button
                  onClick={handleManageParticipants}
                  className="flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-purple-500 text-white font-semibold hover:bg-purple-600 transition-colors duration-200"
                >
                  <FaUserCog />
                  <span>{t("manageParticipants")}</span>
                </button>
                {event.status?.toLowerCase() === "upcoming" && (
                  <button
                    onClick={handleStartEvent}
                    disabled={isUpdatingStatus}
                    className="flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-green-500 text-white font-semibold hover:bg-green-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <FaPlay />
                    <span>{t("startEvent")}</span>
                  </button>
                )}
                {event.status?.toLowerCase() === "live" && (
                  <button
                    onClick={handleEndEvent}
                    disabled={isUpdatingStatus}
                    className="flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-red-500 text-white font-semibold hover:bg-red-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <FaStop />
                    <span>{t("endEvent")}</span>
                  </button>
                )}
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed col-span-2"
                >
                  <FaTrash />
                  <span>{isDeleting ? t("deleting") : t("deleteEvent")}</span>
                </button>
              </div>
            </div>
          </motion.div>

          {/* Action buttons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.5 }}
            className="flex gap-4"
          >
            <button
              onClick={() => router.push("/")}
              className="flex-1 px-6 py-3 rounded-full bg-gray-200 text-gray-700 font-semibold hover:bg-gray-300 transition-colors duration-200"
            >
              {t("backToHome")}
            </button>
            <Link
              href="/"
              className="flex-1 px-6 py-3 rounded-full bg-primary text-white font-semibold hover:bg-primary/90 transition-colors duration-200 text-center"
            >
              {t("joinEvent")}
            </Link>
          </motion.div>
        </LiveEventCommon>
      )}
    </>
  );
}

"use client";

import { motion } from "framer-motion";
import { useRouter, useParams } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import LiveEventCommon, { LiveEvent } from "./LiveEventCommon";
import { toast } from "react-toastify";
import { Room, RemoteVideoTrack, RemoteParticipant, RemoteAudioTrack, Track } from "livekit-client";
import { createLiveKitAudienceRoom, setupRemoteTrackSubscription, setupRemoteCameraTrackSubscription, setupRemoteAudioTrackSubscription, cleanupLiveKitRoom } from "../../lib/livekitStreamUtils";
import { FaVolumeUp, FaVolumeMute } from "react-icons/fa";

interface LiveEventParticipantProps {
    event: LiveEvent;
    copied: boolean;
    onCopyLink: () => void;
    userId?: string;
    isLive?: boolean;
}

export default function LiveEventParticipant({ event, copied, onCopyLink, userId, isLive = false }: LiveEventParticipantProps) {
    const router = useRouter();
    const params = useParams();
    const t = useTranslations();

    // LiveKit streaming refs
    const liveKitRoomRef = useRef<Room | null>(null);
    const remoteVideoTrackRef = useRef<RemoteVideoTrack | null>(null); // Screen share track
    const remoteCameraTrackRef = useRef<RemoteVideoTrack | null>(null); // Camera track
    const remoteAudioTrackRef = useRef<RemoteAudioTrack | null>(null); // Microphone audio track
    const remoteScreenShareAudioTrackRef = useRef<RemoteAudioTrack | null>(null); // Screen share audio track
    const videoContainerRef = useRef<HTMLDivElement>(null);
    const cameraContainerRef = useRef<HTMLDivElement>(null);
    const audioElementRef = useRef<HTMLAudioElement | null>(null);
    const videoElementRef = useRef<HTMLVideoElement | null>(null);
    const cameraElementRef = useRef<HTMLVideoElement | null>(null);
    const [isStreaming, setIsStreaming] = useState(false);
    const [isCameraStreaming, setIsCameraStreaming] = useState(false);
    const [isAudioPlaying, setIsAudioPlaying] = useState(false);
    const [audioAutoplayBlocked, setAudioAutoplayBlocked] = useState(false);
    const [connectionError, setConnectionError] = useState<string | null>(null);
    const [retryKey, setRetryKey] = useState(0);

    // SUBSCRIBE: Join room as audience and subscribe to video track
    // Only connect when event status is "live"
    useEffect(() => {
        const startViewing = async () => {
            // Only subscribe if event is live
            if (!isLive) {
                setIsStreaming(false);
                return;
            }

            const livekitUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL || event?.livekitUrl;
            const livekitToken = event?.tokenDetails?.token;
            const livekitRoomName = event?.livekitRoomName;

            if (!livekitUrl || !livekitToken || !livekitRoomName) {
                console.warn("LiveKit configuration missing. Streaming disabled.");
                setIsStreaming(false);
                return;
            }

            try {
                // Clean up any existing connection first
                if (liveKitRoomRef.current) {
                    try {
                        await cleanupLiveKitRoom(
                            liveKitRoomRef.current,
                            remoteVideoTrackRef.current ? [remoteVideoTrackRef.current] : []
                        );
                    } catch (e) {
                        console.error("Error cleaning up existing room:", e);
                    }
                    liveKitRoomRef.current = null;
                    remoteVideoTrackRef.current = null;
                }

                // SUBSCRIBE: Create LiveKit room and join as audience
                console.log('Connecting to LiveKit room:', { url: livekitUrl, roomName: livekitRoomName });
                const room = await createLiveKitAudienceRoom({
                    url: livekitUrl,
                    token: livekitToken,
                    roomName: livekitRoomName,
                });

                console.log('Connected to room:', {
                    name: room.name,
                    remoteParticipants: room.remoteParticipants.size,
                    state: room.state
                });

                liveKitRoomRef.current = room;

                // Set a timeout to detect if no track is received
                const trackTimeout = setTimeout(() => {
                    if (!remoteVideoTrackRef.current) {
                        console.warn('No video track received after 10 seconds');
                        setConnectionError('No video stream available. Please ensure the host is streaming.');
                    }
                }, 10000);

                // SUBSCRIBE: Setup track subscription handlers
                const cleanupSubscription = setupRemoteTrackSubscription(
                    room,
                    (track: RemoteVideoTrack, participant: RemoteParticipant) => {
                        console.log('Track received in callback:', {
                            track: !!track,
                            container: !!videoContainerRef.current,
                            trackKind: track?.kind,
                            trackId: track?.sid,
                            participant: participant?.identity
                        });

                        // Clear timeout since we received a track
                        clearTimeout(trackTimeout);

                        if (track && videoContainerRef.current) {
                            try {
                                remoteVideoTrackRef.current = track;

                                // Create video element if it doesn't exist
                                if (!videoElementRef.current) {
                                    const videoElement = document.createElement('video');
                                    videoElement.autoplay = true;
                                    videoElement.playsInline = true;
                                    videoElement.style.width = '100%';
                                    videoElement.style.height = '100%';
                                    videoElement.style.objectFit = 'contain';
                                    videoElementRef.current = videoElement;
                                    videoContainerRef.current.appendChild(videoElement);
                                    console.log('Video element created and added to container');
                                }

                                // RENDER: Attach track to video element
                                track.attach(videoElementRef.current);
                                console.log('Track attached to video element');

                                // Ensure video plays
                                if (videoElementRef.current) {
                                    videoElementRef.current.play().catch((err) => {
                                        console.error('Error playing video:', err);
                                    });
                                }

                                setIsStreaming(true);
                                setConnectionError(null);
                            } catch (error: any) {
                                console.error('Error attaching track:', error);
                                setConnectionError(error.message || 'Failed to attach video track');
                                setIsStreaming(false);
                            }
                        } else {
                            console.warn('Track or container not available:', {
                                hasTrack: !!track,
                                hasContainer: !!videoContainerRef.current
                            });
                        }
                    },
                    (track: RemoteVideoTrack, participant: RemoteParticipant) => {
                        console.log('Track unsubscribed');
                        if (track) {
                            track.detach();
                            remoteVideoTrackRef.current = null;
                        }
                        if (videoElementRef.current) {
                            videoElementRef.current.remove();
                            videoElementRef.current = null;
                        }
                        setIsStreaming(false);
                    }
                );

                // SUBSCRIBE: Setup camera track subscription handlers
                const cleanupCameraSubscription = setupRemoteCameraTrackSubscription(
                    room,
                    (track: RemoteVideoTrack, participant: RemoteParticipant) => {
                        console.log('Camera track received in callback:', {
                            track: !!track,
                            container: !!cameraContainerRef.current,
                            trackKind: track?.kind,
                            trackId: track?.sid,
                            participant: participant?.identity
                        });

                        if (track && cameraContainerRef.current) {
                            try {
                                remoteCameraTrackRef.current = track;

                                // Create camera video element if it doesn't exist
                                if (!cameraElementRef.current) {
                                    const cameraElement = document.createElement('video');
                                    cameraElement.autoplay = true;
                                    cameraElement.playsInline = true;
                                    cameraElement.style.width = '100%';
                                    cameraElement.style.height = '100%';
                                    cameraElement.style.objectFit = 'cover';
                                    cameraElement.style.borderRadius = '0.5rem';
                                    cameraElementRef.current = cameraElement;
                                    cameraContainerRef.current.appendChild(cameraElement);
                                    console.log('Camera video element created and added to container');
                                }

                                // RENDER: Attach camera track to video element
                                track.attach(cameraElementRef.current);
                                console.log('Camera track attached to video element');

                                // Ensure video plays
                                if (cameraElementRef.current) {
                                    cameraElementRef.current.play().catch((err) => {
                                        console.error('Error playing camera video:', err);
                                    });
                                }

                                setIsCameraStreaming(true);
                            } catch (error: any) {
                                console.error('Error attaching camera track:', error);
                                setIsCameraStreaming(false);
                            }
                        }
                    },
                    (track: RemoteVideoTrack, participant: RemoteParticipant) => {
                        console.log('Camera track unsubscribed');
                        if (track) {
                            track.detach();
                            remoteCameraTrackRef.current = null;
                        }
                        if (cameraElementRef.current) {
                            cameraElementRef.current.remove();
                            cameraElementRef.current = null;
                        }
                        setIsCameraStreaming(false);
                    }
                );

                // SUBSCRIBE: Setup audio track subscription handlers
                const cleanupAudioSubscription = setupRemoteAudioTrackSubscription(
                    room,
                    async (track: RemoteAudioTrack, participant: RemoteParticipant) => {
                        console.log('Audio track received in callback:', {
                            track: !!track,
                            trackKind: track?.kind,
                            trackId: track?.sid,
                            participant: participant?.identity
                        });

                        if (track) {
                            try {
                                // Determine track source by checking participant's publications
                                const publication = Array.from(participant.trackPublications.values()).find(
                                    (pub: any) => pub.track === track || pub.trackSid === track.sid
                                );
                                const isScreenShareAudio = publication?.source === Track.Source.ScreenShareAudio;

                                // Store track in appropriate ref
                                if (isScreenShareAudio) {
                                    remoteScreenShareAudioTrackRef.current = track;
                                    console.log('Screen share audio track stored');
                                } else {
                                    remoteAudioTrackRef.current = track;
                                    console.log('Microphone audio track stored');
                                }

                                // Create audio element if it doesn't exist
                                if (!audioElementRef.current) {
                                    const audioElement = document.createElement('audio');
                                    audioElement.autoplay = true;
                                    audioElement.volume = 1.0; // Set volume to maximum
                                    audioElement.muted = false; // Ensure not muted
                                    audioElement.style.display = 'none'; // Hide audio element
                                    audioElement.style.position = 'absolute';
                                    audioElement.style.width = '0';
                                    audioElement.style.height = '0';
                                    document.body.appendChild(audioElement);
                                    audioElementRef.current = audioElement;
                                    console.log('Audio element created and added to body');

                                    // Add global click handler to enable audio on any user interaction
                                    const globalAudioHandler = () => {
                                        const audioEl = audioElementRef.current;
                                        const hasAudio = (remoteAudioTrackRef.current && !remoteAudioTrackRef.current.isMuted) ||
                                            (remoteScreenShareAudioTrackRef.current && !remoteScreenShareAudioTrackRef.current.isMuted);
                                        if (audioEl && audioEl.paused && hasAudio) {
                                            audioEl.play()
                                                .then(() => {
                                                    console.log('Audio enabled via global interaction');
                                                    setIsAudioPlaying(true);
                                                    setAudioAutoplayBlocked(false);
                                                    // Remove handler after successful play
                                                    document.removeEventListener('click', globalAudioHandler);
                                                    document.removeEventListener('touchstart', globalAudioHandler);
                                                    document.removeEventListener('keydown', globalAudioHandler);
                                                })
                                                .catch(console.error);
                                        }
                                    };

                                    // Listen for user interactions globally
                                    document.addEventListener('click', globalAudioHandler, { passive: true });
                                    document.addEventListener('touchstart', globalAudioHandler, { passive: true });
                                    document.addEventListener('keydown', globalAudioHandler, { passive: true });

                                    // Store handler for cleanup
                                    (audioElementRef.current as any)._globalAudioHandler = globalAudioHandler;
                                }

                                // Combine all audio tracks into a single MediaStream
                                const audioTracks: MediaStreamTrack[] = [];
                                if (remoteAudioTrackRef.current) {
                                    audioTracks.push(remoteAudioTrackRef.current.mediaStreamTrack);
                                }
                                if (remoteScreenShareAudioTrackRef.current) {
                                    audioTracks.push(remoteScreenShareAudioTrackRef.current.mediaStreamTrack);
                                }

                                if (audioTracks.length > 0 && audioElementRef.current) {
                                    // Create a new MediaStream with all audio tracks
                                    const combinedStream = new MediaStream(audioTracks);
                                    audioElementRef.current.srcObject = combinedStream;
                                    console.log('Combined audio tracks into MediaStream:', {
                                        microphoneTrack: !!remoteAudioTrackRef.current,
                                        screenShareAudioTrack: !!remoteScreenShareAudioTrackRef.current,
                                        totalTracks: audioTracks.length
                                    });
                                }

                                // Don't mute the audio element - let individual tracks handle their mute state
                                // The MediaStream will automatically handle track-level muting
                                if (audioElementRef.current) {
                                    audioElementRef.current.muted = false;
                                }

                                // Wait a bit for the MediaStream to be set
                                await new Promise(resolve => setTimeout(resolve, 100));

                                console.log('Audio track attached to audio element', {
                                    trackId: track.sid,
                                    trackKind: track.kind,
                                    trackIsMuted: track.isMuted,
                                    isScreenShareAudio,
                                    elementMuted: audioElementRef.current?.muted,
                                    volume: audioElementRef.current?.volume,
                                    paused: audioElementRef.current?.paused,
                                    readyState: audioElementRef.current?.readyState,
                                    srcObject: !!audioElementRef.current?.srcObject,
                                    hasMediaStream: audioElementRef.current?.srcObject instanceof MediaStream,
                                    audioTracks: audioElementRef.current?.srcObject instanceof MediaStream
                                        ? audioElementRef.current.srcObject.getAudioTracks().length
                                        : 0
                                });

                                // Listen for track mute/unmute events - update combined stream if needed
                                track.on('muted', () => {
                                    console.log(`${isScreenShareAudio ? 'Screen share' : 'Microphone'} audio track muted`);
                                    // Rebuild the combined stream when a track is muted/unmuted
                                    if (audioElementRef.current) {
                                        const audioTracks: MediaStreamTrack[] = [];
                                        if (remoteAudioTrackRef.current && !remoteAudioTrackRef.current.isMuted) {
                                            audioTracks.push(remoteAudioTrackRef.current.mediaStreamTrack);
                                        }
                                        if (remoteScreenShareAudioTrackRef.current && !remoteScreenShareAudioTrackRef.current.isMuted) {
                                            audioTracks.push(remoteScreenShareAudioTrackRef.current.mediaStreamTrack);
                                        }
                                        if (audioTracks.length > 0) {
                                            audioElementRef.current.srcObject = new MediaStream(audioTracks);
                                        }
                                    }
                                });

                                track.on('unmuted', () => {
                                    const audioEl = audioElementRef.current;
                                    console.log(`${isScreenShareAudio ? 'Screen share' : 'Microphone'} audio track unmuted`, audioEl);
                                    if (audioEl) {
                                        // Rebuild the combined stream with unmuted track
                                        const audioTracks: MediaStreamTrack[] = [];
                                        if (remoteAudioTrackRef.current && !remoteAudioTrackRef.current.isMuted) {
                                            audioTracks.push(remoteAudioTrackRef.current.mediaStreamTrack);
                                        }
                                        if (remoteScreenShareAudioTrackRef.current && !remoteScreenShareAudioTrackRef.current.isMuted) {
                                            audioTracks.push(remoteScreenShareAudioTrackRef.current.mediaStreamTrack);
                                        }
                                        if (audioTracks.length > 0) {
                                            audioEl.srcObject = new MediaStream(audioTracks);
                                        }
                                        // Try to play when unmuted
                                        audioEl.play()
                                            .then(() => {
                                                console.log('Audio started after unmute');
                                                setIsAudioPlaying(true);
                                                setAudioAutoplayBlocked(false);
                                            })
                                            .catch((err) => {
                                                console.error('Failed to play audio after unmute:', err);
                                                setIsAudioPlaying(false);
                                                setAudioAutoplayBlocked(true);
                                            });
                                    }
                                });

                                // Ensure audio plays - handle autoplay restrictions
                                // Check if we have at least one unmuted track
                                const hasUnmutedAudio = (remoteAudioTrackRef.current && !remoteAudioTrackRef.current.isMuted) ||
                                    (remoteScreenShareAudioTrackRef.current && !remoteScreenShareAudioTrackRef.current.isMuted);

                                const audioEl = audioElementRef.current;
                                if (audioEl && hasUnmutedAudio) {
                                    const playPromise = audioEl.play();
                                    if (playPromise !== undefined) {
                                        playPromise
                                            .then(() => {
                                                console.log('Audio playback started successfully');
                                                setIsAudioPlaying(true);
                                                // Ensure volume is set after play
                                                if (audioElementRef.current) {
                                                    audioElementRef.current.volume = 1.0;
                                                    audioElementRef.current.muted = false;
                                                }
                                            })
                                            .catch((err) => {
                                                console.error('Error playing audio (autoplay blocked?):', err);
                                                setIsAudioPlaying(false);
                                                setAudioAutoplayBlocked(true);
                                                // The global handler set up when audio element was created will handle user interactions
                                            });
                                    }
                                } else if (!hasUnmutedAudio) {
                                    console.log('All audio tracks are muted, not playing');
                                    setIsAudioPlaying(false);
                                }
                            } catch (error: any) {
                                console.error('Error attaching audio track:', error);
                            }
                        }
                    },
                    (track: RemoteAudioTrack, participant: RemoteParticipant) => {
                        console.log('Audio track unsubscribed');

                        // Determine which track was unsubscribed
                        const publication = Array.from(participant.trackPublications.values()).find(
                            (pub: any) => pub.track === track || pub.trackSid === track.sid
                        );
                        const isScreenShareAudio = publication?.source === Track.Source.ScreenShareAudio;

                        if (track) {
                            track.detach();
                            if (isScreenShareAudio) {
                                remoteScreenShareAudioTrackRef.current = null;
                            } else {
                                remoteAudioTrackRef.current = null;
                            }
                        }

                        // Rebuild the combined stream if we still have other tracks
                        if (audioElementRef.current) {
                            const audioTracks: MediaStreamTrack[] = [];
                            if (remoteAudioTrackRef.current && !remoteAudioTrackRef.current.isMuted) {
                                audioTracks.push(remoteAudioTrackRef.current.mediaStreamTrack);
                            }
                            if (remoteScreenShareAudioTrackRef.current && !remoteScreenShareAudioTrackRef.current.isMuted) {
                                audioTracks.push(remoteScreenShareAudioTrackRef.current.mediaStreamTrack);
                            }

                            if (audioTracks.length > 0) {
                                audioElementRef.current.srcObject = new MediaStream(audioTracks);
                            } else {
                                // No more audio tracks, stop playing
                                setIsAudioPlaying(false);
                            }
                        }
                    }
                );

                // Store cleanup functions for later use
                (room as any)._subscriptionCleanup = cleanupSubscription;
                (room as any)._cameraSubscriptionCleanup = cleanupCameraSubscription;
                (room as any)._audioSubscriptionCleanup = cleanupAudioSubscription;
                (room as any)._trackTimeout = trackTimeout;

            } catch (error: any) {
                console.error("Viewing error:", error);
                const errorMessage = error.message || t("failedToConnectToStream");
                setConnectionError(errorMessage);
                toast.error(errorMessage);
                setIsStreaming(false);
            }
        };

        startViewing();

        // Cleanup function: Leave room and cleanup on unmount
        return () => {
            const cleanup = async () => {
                // Stop remote tracks
                if (remoteVideoTrackRef.current) {
                    remoteVideoTrackRef.current.detach();
                    remoteVideoTrackRef.current = null;
                }
                if (remoteCameraTrackRef.current) {
                    remoteCameraTrackRef.current.detach();
                    remoteCameraTrackRef.current = null;
                }
                if (remoteAudioTrackRef.current) {
                    remoteAudioTrackRef.current.detach();
                    remoteAudioTrackRef.current = null;
                }
                if (remoteScreenShareAudioTrackRef.current) {
                    remoteScreenShareAudioTrackRef.current.detach();
                    remoteScreenShareAudioTrackRef.current = null;
                }

                // Remove video/audio elements
                if (videoElementRef.current) {
                    videoElementRef.current.remove();
                    videoElementRef.current = null;
                }
                if (cameraElementRef.current) {
                    cameraElementRef.current.remove();
                    cameraElementRef.current = null;
                }
                if (audioElementRef.current) {
                    // Remove global audio handler if exists
                    const globalHandler = (audioElementRef.current as any)?._globalAudioHandler;
                    if (globalHandler) {
                        document.removeEventListener('click', globalHandler);
                        document.removeEventListener('touchstart', globalHandler);
                        document.removeEventListener('keydown', globalHandler);
                    }
                    audioElementRef.current.remove();
                    audioElementRef.current = null;
                }

                // Clean up LiveKit room
                if (liveKitRoomRef.current) {
                    const cleanupSubscription = (liveKitRoomRef.current as any)._subscriptionCleanup;
                    if (cleanupSubscription) {
                        cleanupSubscription();
                    }
                    const cleanupCameraSubscription = (liveKitRoomRef.current as any)._cameraSubscriptionCleanup;
                    if (cleanupCameraSubscription) {
                        cleanupCameraSubscription();
                    }
                    const cleanupAudioSubscription = (liveKitRoomRef.current as any)._audioSubscriptionCleanup;
                    if (cleanupAudioSubscription) {
                        cleanupAudioSubscription();
                    }
                    const trackTimeout = (liveKitRoomRef.current as any)._trackTimeout;
                    if (trackTimeout) {
                        clearTimeout(trackTimeout);
                    }
                    const tracksToCleanup: (RemoteVideoTrack | RemoteAudioTrack)[] = [];
                    if (remoteVideoTrackRef.current) tracksToCleanup.push(remoteVideoTrackRef.current);
                    if (remoteCameraTrackRef.current) tracksToCleanup.push(remoteCameraTrackRef.current);
                    if (remoteAudioTrackRef.current) tracksToCleanup.push(remoteAudioTrackRef.current);
                    if (remoteScreenShareAudioTrackRef.current) tracksToCleanup.push(remoteScreenShareAudioTrackRef.current);
                    await cleanupLiveKitRoom(
                        liveKitRoomRef.current,
                        tracksToCleanup
                    );
                }

                liveKitRoomRef.current = null;
                setIsStreaming(false);
                setConnectionError(null);
            };
            cleanup();
        };
    }, [event.status, event.id, event.livekitToken, event.livekitRoomName, event.livekitUrl, isLive, retryKey, t]);

    const unmuteRef = useRef<HTMLButtonElement | null>(null);
    useEffect(() => {
        if (unmuteRef.current && audioAutoplayBlocked) {
            unmuteRef.current.click();
        }
    }, [unmuteRef.current, audioAutoplayBlocked]);

    const handleUnmute = async () => {
        const audioEl = audioElementRef.current;
        const hasUnmutedAudio = (remoteAudioTrackRef.current && !remoteAudioTrackRef.current.isMuted) ||
            (remoteScreenShareAudioTrackRef.current && !remoteScreenShareAudioTrackRef.current.isMuted);
        if (audioEl && hasUnmutedAudio) {
            try {
                await audioEl.play();
                setIsAudioPlaying(true);
                setAudioAutoplayBlocked(false);
                console.log('Audio enabled manually');
            } catch (err) {
                console.error('Failed to enable audio:', err);
            }
        }
    }

    return (
        <>
            {isLive ? (
                <>
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.3 }}
                        className="w-full mb-6"
                    >
                        <div
                            className="w-full bg-black rounded-2xl overflow-hidden relative"
                            style={{
                                minHeight: '400px',
                                aspectRatio: '16/9',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                        >
                            <div
                                ref={videoContainerRef}
                                className="w-full h-full"
                                style={{
                                    display: isStreaming ? 'block' : 'none'
                                }}
                            />
                            {!isStreaming && (
                                <div className="absolute inset-0 flex items-center justify-center text-white text-center p-8">
                                    <div>
                                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
                                        <p>{connectionError || t("connectingToLiveStream")}</p>
                                        {connectionError && (
                                            <button
                                                onClick={() => {
                                                    setConnectionError(null);
                                                    setIsStreaming(false);
                                                    setRetryKey(prev => prev + 1);
                                                }}
                                                className="mt-4 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
                                            >
                                                {t("retry") || "Retry"}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </motion.div>

                    {/* Enable Audio Button - shown when autoplay is blocked */}
                    {audioAutoplayBlocked && ((remoteAudioTrackRef.current && !remoteAudioTrackRef.current.isMuted) ||
                        (remoteScreenShareAudioTrackRef.current && !remoteScreenShareAudioTrackRef.current.isMuted)) && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.3 }}
                                className="fixed bottom-4 left-4 z-50"
                            >
                                <button
                                    ref={unmuteRef}
                                    onClick={handleUnmute}
                                    className="flex items-center gap-2 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg shadow-lg font-semibold transition-colors duration-200"
                                >
                                    <FaVolumeUp />
                                    <span>{t("enableAudio") || "Enable Audio"}</span>
                                </button>
                            </motion.div>
                        )}

                    {/* Camera video container - positioned at bottom near chat widget */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.4 }}
                        className="fixed bottom-4 right-4 z-40"
                        style={{
                            width: '200px',
                            height: '150px',
                        }}
                    >
                        <div
                            ref={cameraContainerRef}
                            className="w-full h-full bg-black rounded-lg overflow-hidden shadow-2xl border-2 border-white/20"
                            style={{
                                display: isCameraStreaming ? 'block' : 'none'
                            }}
                        />
                        {!isCameraStreaming && (
                            <div className="w-full h-full bg-gray-800 rounded-lg flex items-center justify-center border-2 border-gray-600">
                                <div className="text-center text-white/50 text-xs">
                                    <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                    </svg>
                                    <p>{t("cameraOff") || "Camera Off"}</p>
                                </div>
                            </div>
                        )}
                    </motion.div>
                </>
            ) : (
                <LiveEventCommon event={event} copied={copied} onCopyLink={onCopyLink}>
                    {/* Video container for remote stream - Only show when event is live */}

                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.3 }}
                        className="w-full mb-6"
                    >
                        <div className="w-full bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl overflow-hidden relative border-2 border-gray-200"
                            style={{
                                minHeight: '400px',
                                aspectRatio: '16/9',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                        >
                            <div className="text-center p-8">
                                {event.status?.toLowerCase() === "past" || event.status?.toLowerCase() === "ended" ? (
                                    <>
                                        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <svg
                                                className="w-10 h-10 text-red-500"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                                                />
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                                />
                                            </svg>
                                        </div>
                                        <h3 className="text-2xl font-semibold text-gray-800 mb-2">
                                            {t("liveEnd")}
                                        </h3>
                                        <p className="text-gray-600 mb-4">
                                            {t("liveEventEndedMessage")}
                                        </p>
                                        {event.scheduledDateTime && (
                                            <p className="text-sm text-gray-500">
                                                {t("eventWasScheduledFor")}: {new Date(event.scheduledDateTime).toLocaleString()}
                                            </p>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <svg
                                                className="w-10 h-10 text-gray-400"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                                                />
                                            </svg>
                                        </div>
                                        <h3 className="text-2xl font-semibold text-gray-800 mb-2">
                                            {t("eventNotLiveYet")}
                                        </h3>
                                        <p className="text-gray-600 mb-4">
                                            {event.status?.toLowerCase() === "upcoming"
                                                ? t("eventWillStartSoon")
                                                : t("eventNotCurrentlyLive")}
                                        </p>
                                        {event.scheduledDateTime && (
                                            <p className="text-sm text-gray-500">
                                                {t("scheduledFor")}: {new Date(event.scheduledDateTime).toLocaleString()}
                                            </p>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </motion.div>


                    {/* Action buttons */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.4 }}
                        className="flex gap-4"
                    >
                        <button
                            onClick={() => router.push("/")}
                            className="flex-1 px-6 py-3 rounded-full bg-gray-200 text-gray-700 font-semibold hover:bg-gray-300 transition-colors duration-200"
                        >
                            {t("backToHome")}
                        </button>
                        {/* {userId && (
                            <Link
                                href="/"
                                className="flex-1 px-6 py-3 rounded-full bg-primary text-white font-semibold hover:bg-primary/90 transition-colors duration-200 text-center"
                            >
                                {t("joinEvent")}
                            </Link>
                        )} */}
                        {!userId && (
                            <Link
                                href={`/${params?.locale || 'en'}/auth?mode=login`}
                                className="flex-1 px-6 py-3 rounded-full bg-primary text-white font-semibold hover:bg-primary/90 transition-colors duration-200 text-center"
                            >
                                {t("loginToJoin")}
                            </Link>
                        )}
                    </motion.div>
                </LiveEventCommon>
            )}
        </>
    );
}


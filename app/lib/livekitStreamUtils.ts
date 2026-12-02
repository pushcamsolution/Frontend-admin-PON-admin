/**
 * LiveKit Web SDK Streaming Utilities
 * Handles stream capture, publishing, and subscription for live wheel streaming
 */

import { Room, RoomEvent, Track, LocalVideoTrack, RemoteVideoTrack, RemoteParticipant, Participant, createLocalScreenTracks, createLocalVideoTrack, createLocalAudioTrack, ConnectionState, DisconnectReason, LocalAudioTrack, RemoteAudioTrack } from 'livekit-client';

export interface LiveKitConfig {
    url: string;
    token: string;
    roomName: string;
}

/**
 * Create screen share track using LiveKit's createLocalScreenTracks
 * This will prompt the user to select what to share (screen, window, or tab)
 * Returns both video and audio tracks (audio track may be null if not available)
 */
export async function createScreenShareTrack(): Promise<{ videoTrack: LocalVideoTrack; audioTrack: LocalAudioTrack | null }> {
    try {
        // Use LiveKit's createLocalScreenTracks which internally uses getDisplayMedia()
        // Options format: resolution is directly on the options object, not nested in video
        // audio: true enables capturing audio from the shared tab/window
        // systemAudio: 'include' allows capturing system audio if sharing entire screen
        const tracks = await createLocalScreenTracks({
            audio: true, // Enable audio capture from shared tab/window
            resolution: {
                width: 1920,
                height: 1080,
                frameRate: 60,
            },
            // surfaceSwitching: 'include',
            selfBrowserSurface: 'include',
            systemAudio: 'include', // Include system audio when sharing entire screen
            preferCurrentTab: true
        });

        const screenTrack = tracks.find(
            (t) => t.kind === Track.Kind.Video
        ) as LocalVideoTrack;

        const screenAudioTrack = tracks.find(
            (t) => t.kind === Track.Kind.Audio
        ) as LocalAudioTrack | undefined;

        if (!screenTrack) {
            throw new Error('No video track found in screen share');
        }

        // Set bitrate constraints on the underlying MediaStreamTrack for high quality
        // This helps ensure high quality encoding
        try {
            const mediaStreamTrack = screenTrack.mediaStreamTrack;
            if (mediaStreamTrack && mediaStreamTrack.getSettings) {
                const settings = mediaStreamTrack.getSettings();
                // Apply bitrate constraints if supported
                if (mediaStreamTrack.applyConstraints) {
                    await mediaStreamTrack.applyConstraints({
                        width: { ideal: 1920 },
                        height: { ideal: 1080 },
                        frameRate: { ideal: 60 },
                        // Bitrate is typically controlled via encoding parameters
                        // which we'll set when publishing
                    } as MediaTrackConstraints);
                }
            }
        } catch (constraintError) {
            console.warn('Could not apply bitrate constraints to screen track:', constraintError);
            // Continue anyway - bitrate will be set during publishing
        }

        return {
            videoTrack: screenTrack,
            audioTrack: screenAudioTrack || null
        };
    } catch (error: any) {
        console.error('Failed to create screen share track:', error);
        throw new Error('Failed to start screen sharing. Please make sure you grant permission.');
    }
}

/**
 * Create camera video track using LiveKit's createLocalVideoTrack
 * This will prompt the user for camera permission
 */
export async function createCameraVideoTrack(): Promise<LocalVideoTrack> {
    try {
        const cameraTrack = await createLocalVideoTrack({
            resolution: {
                width: 1280,
                height: 720,
            },
            facingMode: 'user', // Front-facing camera
        });

        if (!cameraTrack) {
            throw new Error('No video track found from camera');
        }

        return cameraTrack;
    } catch (error: any) {
        console.error('Failed to create camera video track:', error);
        throw new Error('Failed to access camera. Please make sure you grant permission.');
    }
}

/**
 * Create audio track using LiveKit's createLocalAudioTrack
 * This will prompt the user for microphone permission
 */
export async function createAudioTrack(): Promise<LocalAudioTrack> {
    try {
        const audioTrack = await createLocalAudioTrack({
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
        });

        if (!audioTrack) {
            throw new Error('No audio track found from microphone');
        }

        return audioTrack;
    } catch (error: any) {
        console.error('Failed to create audio track:', error);
        throw new Error('Failed to access microphone. Please make sure you grant permission.');
    }
}

/**
 * Create LiveKit room and connect as host (publisher)
 * Waits for the connection to be fully established before returning
 */
export async function createLiveKitRoom(config: LiveKitConfig): Promise<Room> {
    const room = new Room({
        adaptiveStream: true,
        dynacast: true,
        videoCaptureDefaults: {
            resolution: {
                width: 1920,
                height: 1080,
            },
            frameRate: 60,
        },
    });

    try {
        // Start the connection
        await room.connect(config.url, config.token);

        // Wait for the connection to be fully established
        // The connect() promise resolves when connection is initiated,
        // but we need to wait for the engine to be ready
        if (room.state !== ConnectionState.Connected) {
            // Wait for Connected event with a timeout
            await new Promise<void>((resolve, reject) => {
                const timeout = setTimeout(() => {
                    room.off(RoomEvent.Connected, onConnected);
                    room.off(RoomEvent.Disconnected, onDisconnected);
                    reject(new Error('Connection timeout: Room did not connect within 10 seconds'));
                }, 10000);

                const onConnected = () => {
                    clearTimeout(timeout);
                    room.off(RoomEvent.Connected, onConnected);
                    room.off(RoomEvent.Disconnected, onDisconnected);
                    resolve();
                };

                const onDisconnected = (reason?: DisconnectReason) => {
                    clearTimeout(timeout);
                    room.off(RoomEvent.Connected, onConnected);
                    room.off(RoomEvent.Disconnected, onDisconnected);
                    reject(new Error(`Connection failed: ${reason || 'Unknown reason'}`));
                };

                // Set up event listeners first
                room.once(RoomEvent.Connected, onConnected);
                room.once(RoomEvent.Disconnected, onDisconnected);

                // Check if already connected (race condition protection)
                if (room.state === ConnectionState.Connected) {
                    clearTimeout(timeout);
                    room.off(RoomEvent.Connected, onConnected);
                    room.off(RoomEvent.Disconnected, onDisconnected);
                    resolve();
                }
            });
        }

        // Additional wait to ensure WebRTC peer connection is fully established
        // The Connected event fires, but the peer connection might need a moment
        await new Promise(resolve => setTimeout(resolve, 500));

        // Verify room is still connected before returning
        if (room.state !== ConnectionState.Connected) {
            throw new Error(`Room connection lost. Current state: ${room.state}`);
        }

        console.log('LiveKit room fully connected, state:', room.state);
        return room;
    } catch (error: any) {
        console.error('Failed to connect to LiveKit room:', error);
        // Only disconnect if room is in a connected/connecting state
        // Don't disconnect if already disconnected to avoid closing peer connection
        if (room.state === ConnectionState.Connected || room.state === ConnectionState.Connecting) {
            try {
                await room.disconnect();
            } catch (cleanupError) {
                console.error('Error during cleanup:', cleanupError);
            }
        }
        throw error;
    }
}

/**
 * Create LiveKit room and connect as audience (subscriber only)
 * Waits for the connection to be fully established before returning
 */
export async function createLiveKitAudienceRoom(config: LiveKitConfig): Promise<Room> {
    const room = new Room({
        adaptiveStream: true,
        dynacast: true,
    });

    try {
        // Start the connection
        await room.connect(config.url, config.token);

        // Wait for the connection to be fully established
        if (room.state !== ConnectionState.Connected) {
            // Wait for Connected event with a timeout
            await new Promise<void>((resolve, reject) => {
                const timeout = setTimeout(() => {
                    room.off(RoomEvent.Connected, onConnected);
                    room.off(RoomEvent.Disconnected, onDisconnected);
                    reject(new Error('Connection timeout: Room did not connect within 10 seconds'));
                }, 10000);

                const onConnected = () => {
                    clearTimeout(timeout);
                    room.off(RoomEvent.Connected, onConnected);
                    room.off(RoomEvent.Disconnected, onDisconnected);
                    resolve();
                };

                const onDisconnected = (reason?: DisconnectReason) => {
                    clearTimeout(timeout);
                    room.off(RoomEvent.Connected, onConnected);
                    room.off(RoomEvent.Disconnected, onDisconnected);
                    reject(new Error(`Connection failed: ${reason || 'Unknown reason'}`));
                };

                // Set up event listeners first
                room.once(RoomEvent.Connected, onConnected);
                room.once(RoomEvent.Disconnected, onDisconnected);

                // Check if already connected (race condition protection)
                if (room.state === ConnectionState.Connected) {
                    clearTimeout(timeout);
                    room.off(RoomEvent.Connected, onConnected);
                    room.off(RoomEvent.Disconnected, onDisconnected);
                    resolve();
                }
            });
        }

        // Additional wait to ensure WebRTC peer connection is fully established
        await new Promise(resolve => setTimeout(resolve, 500));

        // Verify room is still connected before returning
        if (room.state !== ConnectionState.Connected) {
            throw new Error(`Room connection lost. Current state: ${room.state}`);
        }

        console.log('LiveKit audience room fully connected, state:', room.state);
        return room;
    } catch (error: any) {
        console.error('Failed to connect to LiveKit audience room:', error);
        // Only disconnect if room is in a connected/connecting state
        if (room.state === ConnectionState.Connected || room.state === ConnectionState.Connecting) {
            try {
                await room.disconnect();
            } catch (cleanupError) {
                console.error('Error during cleanup:', cleanupError);
            }
        }
        throw error;
    }
}

/**
 * Publish camera video track to LiveKit room
 * Ensures room is connected before publishing
 */
export async function publishCameraVideoTrack(
    room: Room,
    cameraTrack: LocalVideoTrack
): Promise<LocalVideoTrack> {
    // Verify room is connected before publishing
    if (room.state !== ConnectionState.Connected) {
        throw new Error(`Cannot publish track: Room is not connected. Current state: ${room.state}`);
    }

    // Double-check that the room is still connected (race condition protection)
    let retries = 3;
    while (retries > 0 && room.state !== ConnectionState.Connected) {
        await new Promise(resolve => setTimeout(resolve, 200));
        retries--;
    }

    if (room.state !== ConnectionState.Connected) {
        throw new Error(`Cannot publish track: Room disconnected. Current state: ${room.state}`);
    }

    try {
        console.log('Publishing camera video track, room state:', room.state);

        // Publish the track with Camera source
        await room.localParticipant.publishTrack(cameraTrack, {
            source: Track.Source.Camera,
        });

        console.log('Camera video track published successfully');
        return cameraTrack;
    } catch (error: any) {
        console.error('Error publishing camera track:', error);
        throw error;
    }
}

/**
 * Publish audio track to LiveKit room
 * Ensures room is connected before publishing
 */
export async function publishAudioTrack(
    room: Room,
    audioTrack: LocalAudioTrack
): Promise<LocalAudioTrack> {
    // Verify room is connected before publishing
    if (room.state !== ConnectionState.Connected) {
        throw new Error(`Cannot publish track: Room is not connected. Current state: ${room.state}`);
    }

    try {
        console.log('Publishing audio track, room state:', room.state);

        // Publish the track with Microphone source
        await room.localParticipant.publishTrack(audioTrack, {
            source: Track.Source.Microphone,
        });

        console.log('Audio track published successfully');
        return audioTrack;
    } catch (error: any) {
        console.error('Error publishing audio track:', error);
        throw error;
    }
}

/**
 * Publish screen share audio track to LiveKit room
 * Ensures room is connected before publishing
 */
export async function publishScreenShareAudioTrack(
    room: Room,
    audioTrack: LocalAudioTrack
): Promise<LocalAudioTrack> {
    // Verify room is connected before publishing
    if (room.state !== ConnectionState.Connected) {
        throw new Error(`Cannot publish track: Room is not connected. Current state: ${room.state}`);
    }

    try {
        console.log('Publishing screen share audio track, room state:', room.state);

        // Publish the track with ScreenShareAudio source
        await room.localParticipant.publishTrack(audioTrack, {
            source: Track.Source.ScreenShareAudio,
        });

        console.log('Screen share audio track published successfully');
        return audioTrack;
    } catch (error: any) {
        console.error('Error publishing screen share audio track:', error);
        throw error;
    }
}

/**
 * Publish screen share track to LiveKit room
 * Ensures room is connected before publishing
 */
export async function publishScreenShareTrack(
    room: Room,
    screenTrack: LocalVideoTrack
): Promise<LocalVideoTrack> {
    // Verify room is connected before publishing
    if (room.state !== ConnectionState.Connected) {
        throw new Error(`Cannot publish track: Room is not connected. Current state: ${room.state}`);
    }

    // Double-check that the room is still connected (race condition protection)
    // Wait a bit if needed for peer connection to be fully ready
    let retries = 3;
    while (retries > 0 && room.state !== ConnectionState.Connected) {
        await new Promise(resolve => setTimeout(resolve, 200));
        retries--;
    }

    if (room.state !== ConnectionState.Connected) {
        throw new Error(`Cannot publish track: Room disconnected. Current state: ${room.state}`);
    }

    try {
        console.log('Publishing screen share track, room state:', room.state);

        // Publish the track with ScreenShare source and high bitrate encoding
        await room.localParticipant.publishTrack(screenTrack, {
            source: Track.Source.ScreenShare,
            // Set encoding options for high quality streaming
            videoEncoding: {
                maxBitrate: 100_000_000, // 6 Mbps for high quality
                maxFramerate: 60,
            },
        });

        console.log('Screen share track published successfully with high bitrate');

        // Handle screen share end event (when user stops sharing via browser UI)
        screenTrack.on('ended', () => {
            console.log('Screen share track ended');
        });

        return screenTrack;
    } catch (error: any) {
        console.error('Error publishing track:', error);
        console.error('Room state at error:', room.state);

        // Check if the error is due to closed peer connection
        const isPeerConnectionError =
            error.message?.includes('closed peer connection') ||
            error.message?.includes('not connected') ||
            error.message?.includes('createOffer');

        if (isPeerConnectionError) {
            // Check if room is still connected
            if (room.state === ConnectionState.Connected) {
                console.log('Peer connection error but room still connected, waiting and retrying...');
                // Wait longer for peer connection to stabilize
                await new Promise(resolve => setTimeout(resolve, 2000));

                // Verify room is still connected before retry
                if (room.state === ConnectionState.Connected) {
                    try {
                        await room.localParticipant.publishTrack(screenTrack, {
                            source: Track.Source.ScreenShare,
                            // Set encoding options for high quality streaming
                            videoEncoding: {
                                maxBitrate: 6_000_000, // 6 Mbps for high quality
                                maxFramerate: 60,
                            },
                        });
                        console.log('Screen share track published successfully on retry with high bitrate');
                        screenTrack.on('ended', () => {
                            console.log('Screen share track ended');
                        });
                        return screenTrack;
                    } catch (retryError: any) {
                        console.error('Retry failed:', retryError);
                        throw new Error(`Failed to publish track after retry: ${retryError.message}`);
                    }
                } else {
                    throw new Error(`Room disconnected during retry. State: ${room.state}`);
                }
            } else {
                throw new Error(`Cannot publish: Room not connected. State: ${room.state}, Error: ${error.message}`);
            }
        }
        throw error;
    }
}

/**
 * Subscribe to remote camera video tracks from LiveKit room
 */
export function setupRemoteCameraTrackSubscription(
    room: Room,
    onTrackSubscribed: (track: RemoteVideoTrack, participant: RemoteParticipant) => void,
    onTrackUnsubscribed?: (track: RemoteVideoTrack, participant: RemoteParticipant) => void
): () => void {
    const handleTrackSubscribed = (
        track: any,
        publication: any,
        participant: RemoteParticipant
    ) => {
        console.log('Camera TrackSubscribed event:', {
            trackKind: track?.kind,
            trackType: track?.constructor?.name,
            publicationSource: publication?.source,
            publicationKind: publication?.kind,
            participantIdentity: participant?.identity
        });

        // Check if it's a video track and specifically Camera source
        if (track && track.kind === 'video' && track instanceof RemoteVideoTrack) {
            // Check if it's a Camera track
            if (publication && publication.source === Track.Source.Camera) {
                console.log('Camera track subscribed, attaching...');
                onTrackSubscribed(track, participant);
            }
        }
    };

    const handleTrackUnsubscribed = (
        track: any,
        publication: any,
        participant: RemoteParticipant
    ) => {
        if (track && track.kind === 'video' && track instanceof RemoteVideoTrack && onTrackUnsubscribed) {
            if (publication && publication.source === Track.Source.Camera) {
                console.log('Camera track unsubscribed');
                onTrackUnsubscribed(track, participant);
            }
        }
    };

    const handleTrackPublished = (publication: any, participant: RemoteParticipant) => {
        console.log('Camera TrackPublished event:', {
            publicationKind: publication?.kind,
            publicationSource: publication?.source,
            isSubscribed: publication?.isSubscribed,
            hasTrack: !!publication?.track,
            participantIdentity: participant?.identity
        });

        // When a track is published, check if it's a Camera video track
        if (publication && publication.kind === 'video' && publication.source === Track.Source.Camera) {
            // If track is already available, use it
            if (publication.track && publication.track instanceof RemoteVideoTrack) {
                console.log('Camera track already available');
                onTrackSubscribed(publication.track, participant);
            }
            // Otherwise, TrackSubscribed event will fire when it becomes available
        }
    };

    const handleParticipantConnected = (participant: RemoteParticipant) => {
        console.log('ParticipantConnected (Camera):', participant.identity);

        // Check all existing track publications
        participant.trackPublications.forEach((publication: any) => {
            console.log('Checking publication (Camera):', {
                kind: publication.kind,
                source: publication.source,
                isSubscribed: publication.isSubscribed,
                hasTrack: !!publication.track
            });

            if (publication.kind === 'video' && publication.source === Track.Source.Camera) {
                if (publication.track && publication.track instanceof RemoteVideoTrack) {
                    console.log('Found existing Camera track');
                    onTrackSubscribed(publication.track, participant);
                } else if (publication.isSubscribed) {
                    console.log('Camera track is subscribed but not yet available, waiting...');
                    // Track is subscribed, wait for it to become available
                    // The TrackSubscribed event will fire when it's ready
                } else {
                    console.log('Camera track exists but not subscribed, subscribing...');
                    // Try to subscribe to the track
                    publication.setSubscribed(true).catch((err: any) => {
                        console.error('Error subscribing to camera track:', err);
                    });
                }
            }
        });
    };

    // Subscribe to all events
    room.on(RoomEvent.TrackSubscribed, handleTrackSubscribed);
    room.on(RoomEvent.TrackUnsubscribed, handleTrackUnsubscribed);
    room.on(RoomEvent.TrackPublished, handleTrackPublished);
    room.on(RoomEvent.ParticipantConnected, handleParticipantConnected);

    // Check for already connected participants
    console.log('Checking existing participants (Camera):', room.remoteParticipants.size);
    room.remoteParticipants.forEach((participant) => {
        handleParticipantConnected(participant);
    });

    // Return cleanup function
    return () => {
        room.off(RoomEvent.TrackSubscribed, handleTrackSubscribed);
        room.off(RoomEvent.TrackUnsubscribed, handleTrackUnsubscribed);
        room.off(RoomEvent.TrackPublished, handleTrackPublished);
        room.off(RoomEvent.ParticipantConnected, handleParticipantConnected);
    };
}

/**
 * Subscribe to remote audio tracks from LiveKit room
 * Handles both Microphone and ScreenShareAudio sources so participants hear
 * the host mic and the shared tab/screen audio.
 */
export function setupRemoteAudioTrackSubscription(
    room: Room,
    onTrackSubscribed: (track: RemoteAudioTrack, participant: RemoteParticipant) => void,
    onTrackUnsubscribed?: (track: RemoteAudioTrack, participant: RemoteParticipant) => void
): () => void {
    const isAudioSourceWeCareAbout = (source: Track.Source | undefined) =>
        source === Track.Source.Microphone || source === Track.Source.ScreenShareAudio;

    const handleTrackSubscribed = (
        track: any,
        publication: any,
        participant: RemoteParticipant
    ) => {
        console.log('Audio TrackSubscribed event:', {
            trackKind: track?.kind,
            trackType: track?.constructor?.name,
            publicationSource: publication?.source,
            publicationKind: publication?.kind,
            participantIdentity: participant?.identity
        });

        // Check if it's an audio track and from a source we care about (mic or screen-share audio)
        if (track && track.kind === 'audio' && track instanceof RemoteAudioTrack) {
            if (publication && isAudioSourceWeCareAbout(publication.source)) {
                console.log('Audio track subscribed (mic or screen-share audio), attaching...');
                onTrackSubscribed(track, participant);
            }
        }
    };

    const handleTrackUnsubscribed = (
        track: any,
        publication: any,
        participant: RemoteParticipant
    ) => {
        if (track && track.kind === 'audio' && track instanceof RemoteAudioTrack && onTrackUnsubscribed) {
            if (publication && isAudioSourceWeCareAbout(publication.source)) {
                console.log('Audio track unsubscribed (mic or screen-share audio)');
                onTrackUnsubscribed(track, participant);
            }
        }
    };

    const handleTrackPublished = (publication: any, participant: RemoteParticipant) => {
        console.log('Audio TrackPublished event:', {
            publicationKind: publication?.kind,
            publicationSource: publication?.source,
            isSubscribed: publication?.isSubscribed,
            hasTrack: !!publication?.track,
            participantIdentity: participant?.identity
        });

        // When a track is published, check if it's an audio track we care about
        if (publication && publication.kind === 'audio' && isAudioSourceWeCareAbout(publication.source)) {
            // If track is already available, use it
            if (publication.track && publication.track instanceof RemoteAudioTrack) {
                console.log('Audio track already available (mic or screen-share audio)');
                onTrackSubscribed(publication.track, participant);
            }
            // Otherwise, TrackSubscribed event will fire when it becomes available
        }
    };

    const handleParticipantConnected = (participant: RemoteParticipant) => {
        console.log('ParticipantConnected (Audio):', participant.identity);

        // Check all existing track publications
        participant.trackPublications.forEach((publication: any) => {
            console.log('Checking publication (Audio):', {
                kind: publication.kind,
                source: publication.source,
                isSubscribed: publication.isSubscribed,
                hasTrack: !!publication.track
            });

            if (publication.kind === 'audio' && isAudioSourceWeCareAbout(publication.source)) {
                if (publication.track && publication.track instanceof RemoteAudioTrack) {
                    console.log('Found existing audio track (mic or screen-share audio)');
                    onTrackSubscribed(publication.track, participant);
                } else if (publication.isSubscribed) {
                    console.log('Audio track is subscribed but not yet available, waiting...');
                    // Track is subscribed, wait for it to become available
                } else {
                    console.log('Audio track exists but not subscribed, subscribing...');
                    // Try to subscribe to the track
                    publication.setSubscribed(true).catch((err: any) => {
                        console.error('Error subscribing to audio track:', err);
                    });
                }
            }
        });
    };

    // Subscribe to all events
    room.on(RoomEvent.TrackSubscribed, handleTrackSubscribed);
    room.on(RoomEvent.TrackUnsubscribed, handleTrackUnsubscribed);
    room.on(RoomEvent.TrackPublished, handleTrackPublished);
    room.on(RoomEvent.ParticipantConnected, handleParticipantConnected);

    // Check for already connected participants
    console.log('Checking existing participants (Audio):', room.remoteParticipants.size);
    room.remoteParticipants.forEach((participant) => {
        handleParticipantConnected(participant);
    });

    // Return cleanup function
    return () => {
        room.off(RoomEvent.TrackSubscribed, handleTrackSubscribed);
        room.off(RoomEvent.TrackUnsubscribed, handleTrackUnsubscribed);
        room.off(RoomEvent.TrackPublished, handleTrackPublished);
        room.off(RoomEvent.ParticipantConnected, handleParticipantConnected);
    };
}

/**
 * Subscribe to remote video tracks from LiveKit room
 */
export function setupRemoteTrackSubscription(
    room: Room,
    onTrackSubscribed: (track: RemoteVideoTrack, participant: RemoteParticipant) => void,
    onTrackUnsubscribed?: (track: RemoteVideoTrack, participant: RemoteParticipant) => void
): () => void {
    const handleTrackSubscribed = (
        track: any,
        publication: any,
        participant: RemoteParticipant
    ) => {
        console.log('TrackSubscribed event:', {
            trackKind: track?.kind,
            trackType: track?.constructor?.name,
            publicationSource: publication?.source,
            publicationKind: publication?.kind,
            participantIdentity: participant?.identity
        });

        // Check if it's a video track and specifically ScreenShare source
        if (track && track.kind === 'video' && track instanceof RemoteVideoTrack) {
            // Check if it's a ScreenShare track
            if (publication && publication.source === Track.Source.ScreenShare) {
                console.log('ScreenShare track subscribed, attaching...');
                onTrackSubscribed(track, participant);
            }
        }
    };

    const handleTrackUnsubscribed = (
        track: any,
        publication: any,
        participant: RemoteParticipant
    ) => {
        if (track && track.kind === 'video' && track instanceof RemoteVideoTrack && onTrackUnsubscribed) {
            if (publication && publication.source === Track.Source.ScreenShare) {
                console.log('ScreenShare track unsubscribed');
                onTrackUnsubscribed(track, participant);
            }
        }
    };

    const handleTrackPublished = (publication: any, participant: RemoteParticipant) => {
        console.log('TrackPublished event:', {
            publicationKind: publication?.kind,
            publicationSource: publication?.source,
            isSubscribed: publication?.isSubscribed,
            hasTrack: !!publication?.track,
            participantIdentity: participant?.identity
        });

        // When a track is published, check if it's a ScreenShare video track
        if (publication && publication.kind === 'video' && publication.source === Track.Source.ScreenShare) {
            // If track is already available, use it
            if (publication.track && publication.track instanceof RemoteVideoTrack) {
                console.log('ScreenShare track already available');
                onTrackSubscribed(publication.track, participant);
            }
            // Otherwise, TrackSubscribed event will fire when it becomes available
        }
    };

    const handleParticipantConnected = (participant: RemoteParticipant) => {
        console.log('ParticipantConnected:', participant.identity);

        // Check all existing track publications
        participant.trackPublications.forEach((publication: any) => {
            console.log('Checking publication:', {
                kind: publication.kind,
                source: publication.source,
                isSubscribed: publication.isSubscribed,
                hasTrack: !!publication.track
            });

            if (publication.kind === 'video' && publication.source === Track.Source.ScreenShare) {
                if (publication.track && publication.track instanceof RemoteVideoTrack) {
                    console.log('Found existing ScreenShare track');
                    onTrackSubscribed(publication.track, participant);
                } else if (publication.isSubscribed) {
                    console.log('ScreenShare track is subscribed but not yet available, waiting...');
                    // Track is subscribed, wait for it to become available
                    // The TrackSubscribed event will fire when it's ready
                } else {
                    console.log('ScreenShare track exists but not subscribed, subscribing...');
                    // Try to subscribe to the track
                    publication.setSubscribed(true).catch((err: any) => {
                        console.error('Error subscribing to track:', err);
                    });
                }
            }
        });
    };

    // Subscribe to all events
    room.on(RoomEvent.TrackSubscribed, handleTrackSubscribed);
    room.on(RoomEvent.TrackUnsubscribed, handleTrackUnsubscribed);
    room.on(RoomEvent.TrackPublished, handleTrackPublished);
    room.on(RoomEvent.ParticipantConnected, handleParticipantConnected);

    // Check for already connected participants
    console.log('Checking existing participants:', room.remoteParticipants.size);
    room.remoteParticipants.forEach((participant) => {
        handleParticipantConnected(participant);
    });

    // Return cleanup function
    return () => {
        room.off(RoomEvent.TrackSubscribed, handleTrackSubscribed);
        room.off(RoomEvent.TrackUnsubscribed, handleTrackUnsubscribed);
        room.off(RoomEvent.TrackPublished, handleTrackPublished);
        room.off(RoomEvent.ParticipantConnected, handleParticipantConnected);
    };
}

/**
 * Clean up LiveKit room and tracks
 */
export async function cleanupLiveKitRoom(
    room: Room | null,
    tracks: (LocalVideoTrack | RemoteVideoTrack | LocalAudioTrack | RemoteAudioTrack)[] = []
) {
    // Stop and cleanup tracks
    tracks.forEach(track => {
        if (track) {
            try {
                if (track instanceof LocalVideoTrack) {
                    track.stop();
                    track.detach();
                } else if (track instanceof LocalAudioTrack) {
                    track.stop();
                    track.detach();
                } else if (track instanceof RemoteVideoTrack) {
                    track.detach();
                } else if (track instanceof RemoteAudioTrack) {
                    track.detach();
                }
            } catch (error) {
                console.error('Error stopping track:', error);
            }
        }
    });

    // Disconnect from room
    if (room) {
        try {
            // Unpublish all tracks
            const publications = Array.from(room.localParticipant.trackPublications.values());
            for (const publication of publications) {
                if (publication.track) {
                    try {
                        await room.localParticipant.unpublishTrack(publication.track);
                    } catch (error) {
                        console.error('Error unpublishing track:', error);
                    }
                }
            }

            await room.disconnect();
        } catch (error) {
            console.error('Error disconnecting from LiveKit room:', error);
        }
    }
}


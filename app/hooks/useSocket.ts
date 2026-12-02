"use client";

import { useEffect, useRef, useState, useCallback } from "react";
// Note: Install socket.io-client package: npm install socket.io-client
// @ts-ignore - socket.io-client types will be available after installation
import { Socket, io } from "socket.io-client";

export interface SocketMessage {
    id: string;
    userId: string;
    userName: string;
    message: string;
    timestamp: Date;
    avatar?: string;
}

interface UseSocketOptions {
    url?: string;
    roomId?: string;
    userId?: string;
    userName?: string;
    enabled?: boolean;
    onConnect?: () => void;
    onDisconnect?: () => void;
    onError?: (error: Error) => void;
    onMessage?: (message: SocketMessage) => void;
}

interface UseSocketReturn {
    socket: Socket | null;
    isConnected: boolean;
    isConnecting: boolean;
    error: Error | null;
    sendMessage: (message: string) => void;
    joinRoom: (roomId: string) => void;
    leaveRoom: (roomId: string) => void;
    disconnect: () => void;
    connect: () => void;
}

export function useSocket(options: UseSocketOptions = {}): UseSocketReturn {
    const {
        url,
        roomId,
        userId,
        userName,
        enabled = true,
        onConnect,
        onDisconnect,
        onError,
        onMessage,
    } = options;

    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [error, setError] = useState<Error | null>(null);
    const socketRef = useRef<Socket | null>(null);
    const roomIdRef = useRef<string | undefined>(roomId);

    // Get socket URL from environment or use default
    const getSocketUrl = useCallback(() => {
        if (url) return url;

        // Try to get from environment variable
        const envUrl = process.env.NEXT_PUBLIC_SOCKET_URL;
        if (envUrl) return envUrl;

        // Fallback: derive from API base URL if available
        const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
        if (apiUrl) {
            try {
                const urlObj = new URL(apiUrl);
                return urlObj.origin;
            } catch {
                // If API URL is invalid, use default
            }
        }

        // Default fallback
        return "http://localhost:3001";
    }, [url]);

    // Initialize socket connection
    const connect = useCallback(() => {
        if (socketRef.current?.connected) {
            return;
        }

        setIsConnecting(true);
        setError(null);

        try {
            const socketUrl = getSocketUrl();
            const newSocket = io(socketUrl, {
                transports: ["websocket", "polling"],
                reconnection: true,
                reconnectionAttempts: 5,
                reconnectionDelay: 1000,
                autoConnect: true,
            });

            // Connection event handlers
            newSocket.on("connect", () => {
                console.log("Socket connected:", newSocket.id);
                setIsConnected(true);
                setIsConnecting(false);
                setError(null);

                // Join room if roomId is provided
                if (roomIdRef.current) {
                    newSocket.emit("join-room", roomIdRef.current, { userId, userName });
                }

                // Call onConnect callback
                onConnect?.();
            });

            newSocket.on("disconnect", (reason: string) => {
                console.log("Socket disconnected:", reason);
                setIsConnected(false);
                setIsConnecting(false);
                onDisconnect?.();
            });

            newSocket.on("connect_error", (err: Error) => {
                console.error("Socket connection error:", err);
                setError(err);
                setIsConnecting(false);
                onError?.(err);
            });

            // Listen for incoming messages
            newSocket.on("message", (data: any) => {
                const message: SocketMessage = {
                    id: data.id || `msg-${Date.now()}-${Math.random()}`,
                    userId: data.userId || data.user_id,
                    userName: data.userName || data.user_name || "Unknown",
                    message: data.message || data.text || "",
                    timestamp: data.timestamp ? new Date(data.timestamp) : new Date(),
                    avatar: data.avatar,
                };
                onMessage?.(message);
            });

            // Listen for room-specific messages
            newSocket.on("room-message", (data: any) => {
                const message: SocketMessage = {
                    id: data.id || `msg-${Date.now()}-${Math.random()}`,
                    userId: data.userId || data.user_id,
                    userName: data.userName || data.user_name || "Unknown",
                    message: data.message || data.text || "",
                    timestamp: data.timestamp ? new Date(data.timestamp) : new Date(),
                    avatar: data.avatar,
                };
                onMessage?.(message);
            });

            socketRef.current = newSocket;
            setSocket(newSocket);
        } catch (err) {
            const error = err instanceof Error ? err : new Error("Failed to initialize socket");
            setError(error);
            setIsConnecting(false);
            onError?.(error);
        }
    }, [getSocketUrl, userId, userName, onConnect, onDisconnect, onError, onMessage]);

    // Disconnect socket
    const disconnect = useCallback(() => {
        if (socketRef.current) {
            socketRef.current.disconnect();
            socketRef.current = null;
            setSocket(null);
            setIsConnected(false);
            setIsConnecting(false);
        }
    }, []);

    // Send message
    const sendMessage = useCallback(
        (message: string) => {
            if (!socketRef.current?.connected) {
                console.warn("Socket not connected. Cannot send message.");
                return;
            }

            const messageData = {
                message,
                userId,
                userName,
                timestamp: new Date().toISOString(),
                roomId: roomIdRef.current,
            };

            // Emit message to room if roomId exists, otherwise emit to general chat
            if (roomIdRef.current) {
                socketRef.current.emit("room-message", roomIdRef.current, messageData);
            } else {
                socketRef.current.emit("message", messageData);
            }
        },
        [userId, userName]
    );

    // Join room
    const joinRoom = useCallback(
        (newRoomId: string) => {
            roomIdRef.current = newRoomId;
            if (socketRef.current?.connected) {
                socketRef.current.emit("join-room", newRoomId, { userId, userName });
            }
        },
        [userId, userName]
    );

    // Leave room
    const leaveRoom = useCallback(
        (roomIdToLeave: string) => {
            if (socketRef.current?.connected) {
                socketRef.current.emit("leave-room", roomIdToLeave);
            }
            if (roomIdRef.current === roomIdToLeave) {
                roomIdRef.current = undefined;
            }
        },
        []
    );

    // Initialize connection when enabled
    useEffect(() => {
        if (enabled) {
            // connect();
        }

        return () => {
            disconnect();
        };
    }, [enabled, connect, disconnect]);

    // Update roomId ref when prop changes
    useEffect(() => {
        roomIdRef.current = roomId;
        if (socketRef.current?.connected && roomId) {
            socketRef.current.emit("join-room", roomId, { userId, userName });
        }
    }, [roomId, userId, userName]);

    return {
        socket,
        isConnected,
        isConnecting,
        error,
        sendMessage,
        joinRoom,
        leaveRoom,
        disconnect,
        connect,
    };
}


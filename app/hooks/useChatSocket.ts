"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Socket, io } from "socket.io-client";
import { useAppSelector } from "../store/hooks";
import { getAuthTokenCookie } from "../store/cookieUtils";

// Message types based on documentation
export interface ChatMessage {
    id: string;
    userId: string;
    userName?: string;
    text?: string;
    message?: string; // Alias for text
    type?: 'text' | 'image' | 'video' | 'file' | 'media';
    attachmentIds?: string[];
    timestamp: Date;
    createdAt?: string;
    reactions?: any[];
    [key: string]: any; // Allow for additional fields
}

export interface TypingIndicator {
    conversationId: string;
    userId: string;
    isTyping: boolean;
}

export interface MessageReaction {
    conversationId: string;
    messageId: string;
    userId: string;
    type: string;
    action: 'added' | 'removed';
}

interface UseChatSocketOptions {
    conversationId?: string;
    enabled?: boolean;
    onMessage?: (message: ChatMessage) => void;
    onTyping?: (data: TypingIndicator) => void;
    onReaction?: (data: MessageReaction) => void;
    onConnect?: () => void;
    onDisconnect?: (reason: string) => void;
    onReconnect?: () => void;
    onError?: (error: Error) => void;
}

export interface MessageHistoryResult {
    messages: ChatMessage[];
    page: number;
    totalPages?: number;
    totalCount?: number;
    hasMore: boolean;
}

interface UseChatSocketReturn {
    socket: Socket | null;
    isConnected: boolean;
    isConnecting: boolean;
    error: Error | null;
    sendMessage: (text: string, type?: 'text' | 'image' | 'video' | 'file' | 'media', attachmentIds?: string[]) => void;
    joinConversation: (conversationId: string) => void;
    leaveConversation: (conversationId: string) => void;
    loadMessageHistory: (page?: number, limit?: number) => Promise<MessageHistoryResult | null>;
    sendTyping: (isTyping: boolean) => void;
    addReaction: (messageId: string, type: string) => void;
    removeReaction: (messageId: string, type?: string) => void;
    disconnect: () => void;
    connect: () => void;
}

export function useChatSocket(options: UseChatSocketOptions = {}): UseChatSocketReturn {
    const {
        conversationId,
        enabled = true,
        onMessage,
        onTyping,
        onReaction,
        onConnect,
        onDisconnect,
        onReconnect,
        onError,
    } = options;

    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [error, setError] = useState<Error | null>(null);
    const socketRef = useRef<Socket | null>(null);
    const conversationIdRef = useRef<string | undefined>(conversationId);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const isConnectingRef = useRef(false); // Track if connection is in progress
    const isMountedRef = useRef(true); // Track if component is mounted

    // Store callbacks in refs to avoid recreating connect function
    const callbacksRef = useRef({
        onMessage,
        onTyping,
        onReaction,
        onConnect,
        onDisconnect,
        onReconnect,
        onError,
    });

    // Update callbacks ref when they change
    useEffect(() => {
        callbacksRef.current = {
            onMessage,
            onTyping,
            onReaction,
            onConnect,
            onDisconnect,
            onReconnect,
            onError,
        };
    }, [onMessage, onTyping, onReaction, onConnect, onDisconnect, onReconnect, onError]);

    // Get auth token from Redux store or cookie
    const token = useAppSelector((state: any) => state.auth.token);
    const getToken = useCallback(() => {
        return token || getAuthTokenCookie();
    }, [token]);

    // Get socket URL from environment
    const getSocketUrl = useCallback(() => {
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

        // Default fallback from documentation
        return "http://localhost:9084";
    }, []);

    // Get socket path from environment
    const getSocketPath = useCallback(() => {
        return process.env.NEXT_PUBLIC_SOCKET_PATH || "/socket.io";
    }, []);

    // Helper function to set up event listeners on a socket
    const setupEventListeners = useCallback((socket: Socket) => {
        // Remove existing listeners for our specific events to prevent duplicates
        // We use off() for specific events to avoid removing all listeners (which might include internal socket.io listeners)
        socket.off("connect");
        socket.off("disconnect");
        socket.off("reconnect");
        socket.off("connect_error");
        socket.off("message:new");
        socket.off("typing");
        socket.off("message:reaction");

        console.log("[Socket] Setting up event listeners on socket:", socket.id || "pending connection");

        // Connection event handlers
        socket.on("connect", () => {
            if (!isMountedRef.current) return;
            console.log("Chat socket connected:", socket.id, "Socket ID:", socket.id);
            isConnectingRef.current = false;
            setIsConnected(true);
            setIsConnecting(false);
            setError(null);

            // Join conversation if provided (with a small delay to ensure socket is ready)
            if (conversationIdRef.current) {
                console.log("[Socket] Joining conversation on connect:", conversationIdRef.current, "Socket ID:", socket.id);
                // Small delay to ensure socket is fully ready
                setTimeout(() => {
                    if (socket.connected && conversationIdRef.current) {
                        console.log("[Socket] Emitting join event for conversation:", conversationIdRef.current);
                        socket.emit("join", { conversationId: conversationIdRef.current });
                        console.log("[Socket] Join event emitted. Socket should now be in room for conversation:", conversationIdRef.current);
                    } else {
                        console.warn("[Socket] Cannot join - socket not connected or conversationId missing");
                    }
                }, 100);
            } else {
                console.warn("[Socket] No conversationId to join");
            }

            callbacksRef.current.onConnect?.();
        });

        socket.on("disconnect", (reason: string) => {
            if (!isMountedRef.current) return;
            console.log("Chat socket disconnected:", reason);
            isConnectingRef.current = false;
            setIsConnected(false);
            setIsConnecting(false);
            callbacksRef.current.onDisconnect?.(reason);
        });

        socket.on("reconnect", () => {
            if (!isMountedRef.current) return;
            console.log("Chat socket reconnected, Socket ID:", socket.id);
            isConnectingRef.current = false;
            setIsConnected(true);
            setIsConnecting(false);
            setError(null);

            // Rejoin conversation if provided
            if (conversationIdRef.current) {
                console.log("Rejoining conversation after reconnect:", conversationIdRef.current);
                setTimeout(() => {
                    if (socket.connected && conversationIdRef.current) {
                        socket.emit("join", { conversationId: conversationIdRef.current });
                    }
                }, 100);
            }

            callbacksRef.current.onReconnect?.();
        });

        socket.on("connect_error", (err: Error) => {
            if (!isMountedRef.current) return;
            console.error("Chat socket connection error:", err);
            isConnectingRef.current = false;
            setError(err);
            setIsConnecting(false);
            callbacksRef.current.onError?.(err);
        });

        // Listen for new messages
        // IMPORTANT: Set up listener to ensure we catch all events
        const messageNewHandler = (data: { conversationId: string; message: any }) => {
            console.log("[RECEIVER] message:new handler called!", {
                isMounted: isMountedRef.current,
                conversationId: data.conversationId,
                messageId: data.message?.id || data.message?._id,
                socketId: socket.id,
                currentConversationId: conversationIdRef.current,
                fullData: data
            });

            if (!isMountedRef.current) {
                console.warn("[RECEIVER] Component not mounted, ignoring message");
                return;
            }

            // Verify this message is for the current conversation
            if (conversationIdRef.current && data.conversationId !== conversationIdRef.current) {
                console.warn("[RECEIVER] Received message for different conversation:", {
                    received: data.conversationId,
                    current: conversationIdRef.current
                });
                return;
            }

            const message: ChatMessage = {
                id: data.message.id || data.message._id || `msg-${Date.now()}`,
                userId: data.message.userId || data.message.user_id || data.message.senderId || "",
                userName: data.message.userName || data.message.user_name || data.message.senderName,
                text: data.message.text || data.message.content || "",
                message: data.message.text || data.message.content || "", // Alias
                type: data.message.type || "text",
                attachmentIds: data.message.attachmentIds || data.message.attachments || [],
                timestamp: data.message.createdAt ? new Date(data.message.createdAt) : new Date(),
                createdAt: data.message.createdAt,
                reactions: data.message.reactions || [],
                ...data.message, // Include all other fields
            };
            console.log("[RECEIVER] Processed message, calling onMessage callback:", message);
            if (callbacksRef.current.onMessage) {
                callbacksRef.current.onMessage(message);
            } else {
                console.warn("[RECEIVER] onMessage callback is not set!");
            }
        };

        socket.on("message:new", messageNewHandler);
        console.log("[Socket] message:new listener registered");

        // Listen for typing indicators
        socket.on("typing", (data: TypingIndicator) => {
            console.log("someone is typing")
            if (!isMountedRef.current) return;
            callbacksRef.current.onTyping?.(data);
        });

        // Listen for reactions
        socket.on("message:reaction", (data: MessageReaction) => {
            if (!isMountedRef.current) return;
            callbacksRef.current.onReaction?.(data);
        });

        // Debug: Log all socket events (in development)
        if (process.env.NODE_ENV === 'development') {
            socket.onAny((event, ...args) => {
                // Filter out ping/pong events to reduce noise
                if (event !== 'ping' && event !== 'pong') {
                    console.log(`[Socket Event] ${event}:`, args.length > 0 ? args : '(no args)');
                }
                // Specifically log message:new events with more detail
                if (event === 'message:new') {
                    console.log(`[Socket Event] MESSAGE:NEW RECEIVED!`, args);
                }
            });
        }

        // Verify event listener is set up
        console.log("[Socket] Event listeners set up. Waiting for connection...");
        console.log("[Socket] message:new listener registered:", !!socket.hasListeners('message:new'));
    }, []);

    // Initialize socket connection
    const connect = useCallback(() => {
        // Prevent multiple connection attempts
        if (socketRef.current?.connected || isConnectingRef.current) {
            return;
        }

        const authToken = getToken();
        if (!authToken) {
            const err = new Error("Authentication token required");
            setError(err);
            callbacksRef.current.onError?.(err);
            return;
        }

        isConnectingRef.current = true;
        setIsConnecting(true);
        setError(null);

        try {
            const socketUrl = getSocketUrl();
            const socketPath = getSocketPath();

            console.log("[Socket] Creating new socket connection:", { socketUrl, socketPath, hasToken: !!authToken });

            const newSocket = io(socketUrl, {
                path: socketPath,
                transports: ["websocket", "polling"],
                reconnection: true,
                reconnectionAttempts: 5,
                reconnectionDelay: 1000,
                autoConnect: true,
                auth: {
                    token: authToken,
                },
            });

            // Set up event listeners BEFORE connection (important!)
            // This ensures we catch all events, even if socket connects immediately
            setupEventListeners(newSocket);

            socketRef.current = newSocket;
            setSocket(newSocket);
        } catch (err) {
            isConnectingRef.current = false;
            const error = err instanceof Error ? err : new Error("Failed to initialize socket");
            setError(error);
            setIsConnecting(false);
            callbacksRef.current.onError?.(error);
        }
    }, [getToken, getSocketUrl, getSocketPath]);

    // Disconnect socket
    const disconnect = useCallback(() => {
        if (socketRef.current) {
            // Mark as not connecting to prevent new connection attempts
            isConnectingRef.current = false;

            // Leave conversation before disconnecting (if connected)
            if (socketRef.current.connected && conversationIdRef.current) {
                try {
                    socketRef.current.emit("leave", { conversationId: conversationIdRef.current });
                } catch (err) {
                    console.warn("Error leaving conversation:", err);
                }
            }

            // Remove all listeners to prevent memory leaks
            socketRef.current.removeAllListeners();

            // Disconnect the socket
            socketRef.current.disconnect();
            socketRef.current = null;
            setSocket(null);

            if (isMountedRef.current) {
                setIsConnected(false);
                setIsConnecting(false);
            }
        }
    }, []);

    // Join conversation
    const joinConversation = useCallback(
        (convId: string) => {
            conversationIdRef.current = convId;
            if (socketRef.current?.connected) {
                socketRef.current.emit("join", { conversationId: convId });
            }
        },
        []
    );

    // Leave conversation
    const leaveConversation = useCallback((convId: string) => {
        if (socketRef.current?.connected) {
            socketRef.current.emit("leave", { conversationId: convId });
        }
        if (conversationIdRef.current === convId) {
            conversationIdRef.current = undefined;
        }
    }, []);

    // Send message
    const sendMessage = useCallback(
        (
            text: string,
            type: 'text' | 'image' | 'video' | 'file' | 'media' = 'text',
            attachmentIds: string[] = []
        ) => {
            if (!socketRef.current?.connected) {
                console.warn("Socket not connected. Cannot send message.");
                return;
            }

            if (!conversationIdRef.current) {
                console.warn("No conversation ID. Cannot send message.");
                return;
            }
            console.log("Sending message:", {
                conversationId: conversationIdRef.current,
                text,
                type,
                attachmentIds,
            });

            console.log("[SENDER] Sending message:", {
                conversationId: conversationIdRef.current,
                text,
                type,
                attachmentIds,
                socketId: socketRef.current.id,
            });

            socketRef.current.emit(
                "message:send",
                {
                    conversationId: conversationIdRef.current,
                    text,
                    type,
                    attachmentIds,
                },
                (response: { ok: boolean; message?: any; error?: string }) => {
                    console.log("[SENDER] Message send response:", response);
                    if (response.ok && response.message) {
                        // Add the message from response for optimistic update on sender side
                        // The server will emit message:new to all participants including sender
                        // This provides immediate feedback while waiting for the event
                        const message: ChatMessage = {
                            id: response.message.id || response.message._id || `msg-${Date.now()}`,
                            userId: response.message.userId || response.message.user_id || response.message.senderId || "",
                            userName: response.message.userName || response.message.user_name || response.message.senderName,
                            text: response.message.text || response.message.content || "",
                            message: response.message.text || response.message.content || "",
                            type: response.message.type || "text",
                            attachmentIds: response.message.attachmentIds || response.message.attachments || [],
                            timestamp: response.message.createdAt ? new Date(response.message.createdAt) : new Date(),
                            createdAt: response.message.createdAt,
                            reactions: response.message.reactions || [],
                            ...response.message,
                        };
                        console.log("[SENDER] Adding message from response (optimistic update):", message);
                        callbacksRef.current.onMessage?.(message);
                    } else if (!response.ok) {
                        console.error("[SENDER] Failed to send message:", response.error);
                        const err = new Error(response.error || "Failed to send message");
                        setError(err);
                        callbacksRef.current.onError?.(err);
                    }
                }
            );
        },
        [onError]
    );

    // Load message history
    const loadMessageHistory = useCallback(
        async (page: number = 1, limit: number = 50): Promise<MessageHistoryResult | null> => {
            if (!socketRef.current?.connected) {
                console.warn("Socket not connected. Cannot load message history.");
                return null;
            }

            if (!conversationIdRef.current) {
                console.warn("No conversation ID. Cannot load message history.");
                return null;
            }

            return new Promise((resolve) => {
                socketRef.current!.emit(
                    "message:list",
                    {
                        conversationId: conversationIdRef.current,
                        page,
                        limit,
                    },
                    (response: { ok: boolean; result?: any; error?: string }) => {
                        console.log("message history ", response, {
                            conversationId: conversationIdRef.current,
                            page,
                            limit,
                        })
                        if (response.ok && response.result) {
                            const messages: ChatMessage[] = (response.result.items || response.result.data || []).map(
                                (msg: any) => ({
                                    id: msg.id || msg._id || `msg-${Date.now()}`,
                                    userId: msg.userId || msg.user_id || msg.senderId || "",
                                    userName: msg.userName || msg.user_name || msg.senderName,
                                    text: msg.text || msg.content || "",
                                    message: msg.text || msg.content || "",
                                    type: msg.type || "text",
                                    attachmentIds: msg.attachmentIds || msg.attachments || [],
                                    timestamp: msg.createdAt ? new Date(msg.createdAt) : new Date(),
                                    createdAt: msg.createdAt,
                                    reactions: msg.reactions || [],
                                    ...msg,
                                })
                            );

                            // Extract pagination info from response
                            const totalPages = response.result.totalPages;
                            const totalCount = response.result.totalCount || response.result.count;
                            const currentPage = response.result.page || page;
                            const hasMore = totalPages ? currentPage < totalPages : messages.length === limit;

                            resolve({
                                messages,
                                page: currentPage,
                                totalPages,
                                totalCount,
                                hasMore,
                            });
                        } else {
                            console.error("Failed to load message history:", response.error);
                            resolve(null);
                        }
                    }
                );
            });
        },
        []
    );

    // Send typing indicator
    const sendTyping = useCallback(
        (isTyping: boolean) => {
            if (!socketRef.current?.connected) {
                return;
            }

            if (!conversationIdRef.current) {
                return;
            }

            // Clear existing timeout
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
                typingTimeoutRef.current = null;
            }

            socketRef.current.emit("typing", {
                conversationId: conversationIdRef.current,
                isTyping,
            });

            // Auto-stop typing after 3 seconds
            if (isTyping) {
                typingTimeoutRef.current = setTimeout(() => {
                    socketRef.current?.emit("typing", {
                        conversationId: conversationIdRef.current,
                        isTyping: false,
                    });
                }, 3000);
            }
        },
        []
    );

    // Add reaction
    const addReaction = useCallback(
        (messageId: string, type: string) => {
            if (!socketRef.current?.connected || !conversationIdRef.current) {
                return;
            }

            socketRef.current.emit(
                "message:reaction:add",
                {
                    conversationId: conversationIdRef.current,
                    messageId,
                    type,
                },
                (response: { ok: boolean; message?: any; error?: string }) => {
                    if (!response.ok) {
                        console.error("Failed to add reaction:", response.error);
                    }
                }
            );
        },
        []
    );

    // Remove reaction
    const removeReaction = useCallback(
        (messageId: string, type?: string) => {
            if (!socketRef.current?.connected || !conversationIdRef.current) {
                return;
            }

            socketRef.current.emit(
                "message:reaction:remove",
                {
                    conversationId: conversationIdRef.current,
                    messageId,
                    type,
                },
                (response: { ok: boolean; message?: any; error?: string }) => {
                    if (!response.ok) {
                        console.error("Failed to remove reaction:", response.error);
                    }
                }
            );
        },
        []
    );

    // Initialize connection when enabled
    useEffect(() => {
        isMountedRef.current = true;
        if (enabled && !socketRef.current?.connected && !isConnectingRef.current) {
            connect();
        } else if (!enabled && socketRef.current?.connected) {
            disconnect();
        }

        return () => {
            isMountedRef.current = false;
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
            // Only disconnect on unmount if enabled was true
            if (enabled) {
                disconnect();
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled]); // Only depend on enabled, not connect/disconnect

    // Update conversationId ref when prop changes
    useEffect(() => {
        const prevConversationId = conversationIdRef.current;
        conversationIdRef.current = conversationId;

        if (socketRef.current?.connected) {
            // Leave previous conversation if it changed
            if (prevConversationId && prevConversationId !== conversationId) {
                console.log("Leaving previous conversation:", prevConversationId);
                socketRef.current.emit("leave", { conversationId: prevConversationId });
            }

            // Join new conversation
            if (conversationId) {
                console.log("[Socket] Joining conversation (from useEffect):", conversationId, "Socket ID:", socketRef.current.id);
                socketRef.current.emit("join", { conversationId }, (response?: any) => {
                    console.log("[Socket] Join response (from useEffect):", response);
                });
            }
        }
    }, [conversationId]);

    return {
        socket,
        isConnected,
        isConnecting,
        error,
        sendMessage,
        joinConversation,
        leaveConversation,
        loadMessageHistory,
        sendTyping,
        addReaction,
        removeReaction,
        disconnect,
        connect,
    };
}



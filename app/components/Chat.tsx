"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslations } from "next-intl";
import { FaComments, FaTimes, FaPaperPlane, FaWifi } from "react-icons/fa";
import { useChatSocket, ChatMessage } from "../hooks/useChatSocket";
import { useAppSelector } from "../store/hooks";
import { useAuth } from "../context/AuthContext";

export interface ChatMessageDisplay {
    id: string;
    userId: string;
    userName: string;
    message: string;
    timestamp: Date;
    avatar?: string;
    senderId?: {
        email: string;
        fullname: string;
        id: string;
        username: string;
    }
}

interface ChatProps {
    conversationId?: string;
}

export default function Chat({ conversationId }: ChatProps = {} as ChatProps) {
    const t = useTranslations();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessageDisplay[]>([]);
    const [inputValue, setInputValue] = useState("");
    const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [hasMoreMessages, setHasMoreMessages] = useState(true);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesContainerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Get current user info
    const token = useAppSelector((state: any) => state.auth.token);
    const loginResponse = useAppSelector((state: any) => state.auth.loginResponse);
    const authContext = useAuth();
    const user = authContext?.user || null;
    const currentUser = user || loginResponse?.user;
    const currentUserId = currentUser?._id || currentUser?.id || "";
    const currentUserName = currentUser?.name || currentUser?.username || t("you");

    // Position and styling constants
    const position = "bottom-right";
    const maxHeight = "600px";
    const width = "380px";
    const placeholder = t("typeAMessage");

    // Debug: Log conversationId
    useEffect(() => {
        console.log("[Chat Component] conversationId changed:", conversationId);
    }, [conversationId]);

    // Initialize chat socket connection
    const {
        isConnected,
        isConnecting,
        error,
        sendMessage,
        loadMessageHistory,
        sendTyping,
    } = useChatSocket({
        conversationId,
        enabled: !!token, // Only enable if user is authenticated
        onMessage: (message: ChatMessage) => {
            console.log("Chat component received message:", message);
            // Add incoming message to state (with deduplication)
            const chatMessage: ChatMessageDisplay = {
                id: message.id,
                userId: message.userId || "",
                userName: message.senderId?.fullName || message.user_name || t("unknownUser"),
                message: message.text || message.message || "",
                timestamp: message.timestamp,
                avatar: message.avatar,
            };
            setMessages((prev) => {
                // Check if message already exists (deduplication)
                const exists = prev.some((msg) => msg.id === chatMessage.id);
                if (exists) {
                    console.log("Message already exists, skipping:", chatMessage.id);
                    return prev;
                }
                console.log("Adding new message to state:", chatMessage);
                return [...prev, chatMessage];
            });
        },
        onTyping: (data) => {
            if (data.userId !== currentUserId) {
                if (data.isTyping) {
                    setTypingUsers((prev) => new Set(prev).add(data.userId));
                } else {
                    setTypingUsers((prev) => {
                        const newSet = new Set(prev);
                        newSet.delete(data.userId);
                        return newSet;
                    });
                }
            }
        },
        onConnect: () => {
            console.log("Chat socket connected");
            // Message loading is handled by useEffect when isConnected becomes true
        },
        onDisconnect: (reason) => {
            console.log("Chat socket disconnected:", reason);
            setTypingUsers(new Set());
        },
        onReconnect: () => {
            console.log("Chat socket reconnected");
            // Message loading is handled by useEffect when isConnected becomes true
        },
        onError: (err) => {
            console.error("Chat socket error:", err);
        },
    });

    // Load initial message history with retry mechanism
    const loadInitialMessages = useCallback(async (retryCount = 0) => {
        if (!conversationId) return;
        // Only check isLoadingHistory on first attempt, allow retries
        if (retryCount === 0 && isLoadingHistory) return;

        setIsLoadingHistory(true);
        setCurrentPage(1);
        setHasMoreMessages(true);
        setMessages([]); // Clear existing messages when loading new conversation
        try {
            const result = await loadMessageHistory(1, 50);
            if (result && result.messages.length > 0) {
                const formattedMessages: ChatMessageDisplay[] = result.messages.map((msg) => ({
                    id: msg.id,
                    userId: msg.userId || "",
                    userName: msg.senderId?.fullName || msg.user_name || t("unknownUser"),
                    message: msg.text || msg.message || "",
                    timestamp: msg.timestamp,
                    avatar: msg.avatar,
                }));
                setMessages(formattedMessages);
                setCurrentPage(result.page);
                setHasMoreMessages(result.hasMore);
            } else if (result === null && retryCount < 2) {
                // If loadMessageHistory returns null (socket not ready or conversation not joined), retry
                console.log(`Retrying message load (attempt ${retryCount + 1}/2)...`);
                setTimeout(() => {
                    loadInitialMessages(retryCount + 1);
                }, 500); // Wait 500ms before retry
                return; // Don't set loading to false yet
            } else {
                setMessages([]);
                setHasMoreMessages(false);
            }
        } catch (err) {
            console.error("Failed to load message history:", err);
            // Retry on error if we haven't exceeded retry limit
            if (retryCount < 2) {
                console.log(`Retrying message load after error (attempt ${retryCount + 1}/2)...`);
                setTimeout(() => {
                    loadInitialMessages(retryCount + 1);
                }, 500);
                return; // Don't set loading to false yet
            }
        } finally {
            if (retryCount === 0 || retryCount >= 2) {
                setIsLoadingHistory(false);
            }
        }
    }, [conversationId, loadMessageHistory, isLoadingHistory, t]);

    // Load older messages (pagination)
    const loadOlderMessages = useCallback(async () => {
        if (!conversationId || isLoadingMore || !hasMoreMessages) return;

        setIsLoadingMore(true);
        const container = messagesContainerRef.current;
        const previousScrollHeight = container?.scrollHeight || 0;

        try {
            const nextPage = currentPage + 1;
            const result = await loadMessageHistory(nextPage, 50);
            if (result && result.messages.length > 0) {
                const formattedMessages: ChatMessageDisplay[] = result.messages.map((msg) => ({
                    id: msg.id,
                    userId: msg.userId || "",
                    userName: msg.senderId?.fullName || msg.user_name || t("unknownUser"),
                    message: msg.text || msg.message || "",
                    timestamp: msg.timestamp,
                    avatar: msg.avatar,
                }));
                // Prepend older messages to the beginning of the list
                setMessages((prev) => [...formattedMessages, ...prev]);
                setCurrentPage(result.page);
                setHasMoreMessages(result.hasMore);

                // Maintain scroll position after loading older messages
                if (container) {
                    setTimeout(() => {
                        const newScrollHeight = container.scrollHeight;
                        const scrollDifference = newScrollHeight - previousScrollHeight;
                        container.scrollTop = scrollDifference;
                    }, 0);
                }
            } else {
                setHasMoreMessages(false);
            }
        } catch (err) {
            console.error("Failed to load older messages:", err);
        } finally {
            setIsLoadingMore(false);
        }
    }, [conversationId, loadMessageHistory, isLoadingMore, hasMoreMessages, currentPage, t]);

    // Load messages when conversation changes or when socket connects
    useEffect(() => {
        if (isConnected && conversationId) {
            // Add delay to ensure conversation join is complete before loading messages
            // The join event is emitted with a delay, so we need to wait a bit longer
            const timeoutId = setTimeout(() => {
                loadInitialMessages();
            }, 300); // Wait for join to complete

            return () => clearTimeout(timeoutId);
        }
    }, [conversationId, isConnected]); // eslint-disable-line react-hooks/exhaustive-deps

    // Handle scroll to detect when user scrolls to top (for infinite scroll)
    useEffect(() => {
        const container = messagesContainerRef.current;
        if (!container) return;

        let scrollTimeout: NodeJS.Timeout;
        const handleScroll = () => {
            // Debounce scroll events
            clearTimeout(scrollTimeout);
            scrollTimeout = setTimeout(() => {
                // If user scrolls near the top (within 200px), load more messages
                if (container.scrollTop < 200 && hasMoreMessages && !isLoadingMore && !isLoadingHistory) {
                    loadOlderMessages();
                }
            }, 100);
        };

        container.addEventListener("scroll", handleScroll);
        return () => {
            container.removeEventListener("scroll", handleScroll);
            clearTimeout(scrollTimeout);
        };
    }, [hasMoreMessages, isLoadingMore, isLoadingHistory, loadOlderMessages]);

    // Auto-scroll to bottom when new messages arrive
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Focus input when chat opens
    useEffect(() => {
        if (isOpen && inputRef.current) {
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isOpen]);

    // Handle typing indicator
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setInputValue(value);

        // Send typing indicator
        if (isConnected && value.trim()) {
            sendTyping(true);

            // Clear existing timeout
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }

            // Auto-stop typing after 3 seconds of inactivity
            typingTimeoutRef.current = setTimeout(() => {
                sendTyping(false);
            }, 3000);
        }
    };

    const handleSendMessage = () => {
        if (inputValue.trim()) {
            if (isConnected) {
                // Stop typing indicator
                sendTyping(false);
                if (typingTimeoutRef.current) {
                    clearTimeout(typingTimeoutRef.current);
                    typingTimeoutRef.current = null;
                }

                // Send message via socket
                sendMessage(inputValue.trim(), "text");
            } else {
                // Fallback: add message locally if socket is not connected
                const newMessage: ChatMessageDisplay = {
                    id: `msg-${Date.now()}-${Math.random()}`,
                    userId: currentUserId,
                    userName: currentUserName,
                    message: inputValue.trim(),
                    timestamp: new Date(),
                };
                setMessages((prev) => [...prev, newMessage]);
            }
            setInputValue("");
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    // Cleanup typing timeout on unmount
    useEffect(() => {
        return () => {
            if (typingTimeoutRef.current) {
                clearTimeout(typingTimeoutRef.current);
            }
        };
    }, []);

    // Position classes
    const positionClasses = {
        "bottom-right": "bottom-4 right-4",
        "bottom-left": "bottom-4 left-4",
        "top-right": "top-4 right-4",
        "top-left": "top-4 left-4",
    };

    const toggleButtonPosition = {
        "bottom-right": "bottom-4 right-4",
        "bottom-left": "bottom-4 left-4",
        "top-right": "top-4 right-4",
        "top-left": "top-4 left-4",
    };

    return (
        <>
            {/* Toggle Button */}
            {!isOpen && (
                <motion.button
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsOpen(true)}
                    className={`fixed ${toggleButtonPosition[position]} z-50 bg-primary text-white p-4 rounded-full shadow-2xl hover:bg-primary/90 transition-colors duration-200 flex items-center justify-center`}
                    aria-label={t("openChat")}
                >
                    <FaComments size={24} />
                    {messages.length > 0 && (
                        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                            {messages.length > 99 ? "99+" : messages.length}
                        </span>
                    )}
                </motion.button>
            )}

            {/* Chat Panel */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.8, y: 20 }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className={`fixed ${positionClasses[position]} z-50 bg-white rounded-2xl shadow-2xl border-2 border-gray-200 flex flex-col`}
                        style={{ width, maxHeight, height: "auto" }}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between gap-2 p-4 border-b border-gray-200 bg-gradient-to-r from-primary/10 to-primary/5">
                            <div className="flex items-center gap-2">
                                <FaComments className="text-primary" size={20} />
                                <h3 className="text-lg font-semibold text-gray-800">{t("chat")}</h3>
                                {messages.length > 0 && (
                                    <span className="text-xs bg-primary text-white px-2 py-1 rounded-full">
                                        {messages.length}
                                    </span>
                                )}
                                {/* Connection Status */}
                                <div className="flex items-center gap-1 ml-2">
                                    {isConnecting ? (
                                        <div className="flex items-center gap-1">
                                            <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                                            <span className="text-xs text-gray-500">{t("connecting")}</span>
                                        </div>
                                    ) : isConnected ? (
                                        <div className="flex items-center gap-1" title={t("connected")}>
                                            <FaWifi className="text-green-500" size={12} />
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-1" title={t("disconnected")}>
                                            <FaWifi className="text-red-500 opacity-50" size={12} />
                                        </div>
                                    )}
                                </div>
                            </div>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="text-gray-500 hover:text-gray-700 transition-colors p-1 rounded-full hover:bg-gray-100"
                                aria-label={t("closeChat")}
                            >
                                <FaTimes size={18} />
                            </button>
                        </div>

                        {/* Messages Container */}
                        <div
                            ref={messagesContainerRef}
                            className="flex-1 overflow-y-auto p-4 space-y-3"
                            style={{ maxHeight: `calc(${maxHeight} - 140px)` }}
                        >
                            {isLoadingHistory ? (
                                <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                                    <div className="text-center">
                                        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                                        <p>{t("loadingMessages") || "Loading messages..."}</p>
                                    </div>
                                </div>
                            ) : messages.length === 0 ? (
                                <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                                    <div className="text-center">
                                        <FaComments size={32} className="mx-auto mb-2 opacity-50" />
                                        <p>{t("noMessagesYet") || "No messages yet"}</p>
                                        <p className="text-xs mt-1">{t("startTheConversation") || "Start the conversation"}</p>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {/* Load More Button */}
                                    {hasMoreMessages && (
                                        <div className="flex justify-center py-2">
                                            <button
                                                onClick={loadOlderMessages}
                                                disabled={isLoadingMore}
                                                className="text-xs text-primary hover:text-primary/80 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 px-3 py-1 rounded-full border border-primary/30 hover:bg-primary/5 transition-colors"
                                            >
                                                {isLoadingMore ? (
                                                    <>
                                                        <div className="w-3 h-3 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                                                        <span>{t("loading") || "Loading..."}</span>
                                                    </>
                                                ) : (
                                                    <span>{t("loadOlderMessages") || "Load older messages"}</span>
                                                )}
                                            </button>
                                        </div>
                                    )}
                                    {messages.map((msg) => {
                                        const isCurrentUser = currentUserId && msg.userId === currentUserId;
                                        return (
                                            <div
                                                key={msg.id}
                                                className={`flex ${isCurrentUser ? "justify-end" : "justify-start"}`}
                                            >
                                                <div
                                                    className={`flex flex-col max-w-[80%] ${isCurrentUser ? "items-end" : "items-start"
                                                        }`}
                                                >
                                                    {!isCurrentUser && msg.userName && (
                                                        <span className="text-xs text-gray-500 mb-1 px-2">
                                                            {msg.userName}
                                                        </span>
                                                    )}
                                                    <div
                                                        className={`rounded-2xl px-4 py-2 ${isCurrentUser
                                                            ? "bg-primary text-white rounded-br-sm"
                                                            : "bg-gray-100 text-gray-800 rounded-bl-sm"
                                                            }`}
                                                    >
                                                        <p className="text-sm whitespace-pre-wrap break-words">
                                                            {msg.message}
                                                        </p>
                                                    </div>
                                                    <span className="text-xs text-gray-400 mt-1 px-2">
                                                        {new Date(msg.timestamp).toLocaleTimeString([], {
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                        })}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {/* Typing indicator */}
                                    {typingUsers.size > 0 && (
                                        <div className="flex justify-start">
                                            <div className="flex flex-col max-w-[80%] items-start">
                                                <div className="bg-gray-100 text-gray-800 rounded-2xl rounded-bl-sm px-4 py-2">
                                                    <div className="flex items-center gap-1">
                                                        <span className="text-xs text-gray-500">
                                                            {typingUsers.size === 1
                                                                ? t("someoneIsTyping") || "Someone is typing"
                                                                : `${typingUsers.size} ${t("peopleAreTyping") || "people are typing"}`}
                                                        </span>
                                                        <div className="flex gap-1">
                                                            <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                                                            <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                                                            <div className="w-1 h-1 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="border-t border-gray-200 p-4 bg-gray-50">
                            <div className="flex items-center gap-2">
                                <input
                                    ref={inputRef}
                                    type="text"
                                    value={inputValue}
                                    onChange={handleInputChange}
                                    onKeyPress={handleKeyPress}
                                    placeholder={placeholder}
                                    disabled={!isConnected && !isConnecting}
                                    className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                />
                                <button
                                    onClick={handleSendMessage}
                                    disabled={!inputValue.trim() || (!isConnected && !isConnecting)}
                                    className="bg-primary text-white p-3 rounded-full hover:bg-primary/90 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                                    aria-label={t("sendMessage")}
                                    title={!isConnected && !isConnecting ? t("notConnectedToServer") : t("sendMessage")}
                                >
                                    <FaPaperPlane size={16} />
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}


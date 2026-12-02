"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FaShareAlt, FaTimes, FaFacebook, FaWhatsapp, FaInstagram, FaCopy, FaCheck } from "react-icons/fa";
import { FaX } from "react-icons/fa6";
import { useTranslations } from "next-intl";
import { toast } from "react-toastify";

interface SocialShareWidgetProps {
    eventTitle?: string;
    eventUrl?: string;
    eventDescription?: string;
}

export default function SocialShareWidget({
    eventTitle = "Live Event",
    eventUrl = "",
    eventDescription = "Join this amazing live event!"
}: SocialShareWidgetProps) {
    const t = useTranslations();
    const [isOpen, setIsOpen] = useState(false);
    const [copied, setCopied] = useState(false);

    // Get the current page URL if eventUrl is not provided
    const shareUrl = eventUrl || (typeof window !== "undefined" ? window.location.href : "");
    const shareText = `${eventTitle} - ${eventDescription}`;

    const handleCopyLink = () => {
        if (typeof window !== "undefined" && navigator.clipboard) {
            navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            toast.success(t("eventLinkCopiedToClipboard"));
            setTimeout(() => setCopied(false), 2000);
        } else {
            toast.error(t("failedToCopyLink"));
        }
    };

    const handleShare = (platform: "facebook" | "whatsapp" | "x" | "instagram") => {
        if (platform === "instagram") {
            // Instagram doesn't have a direct web share URL, so we copy the link to clipboard
            if (typeof window !== "undefined" && navigator.clipboard) {
                navigator.clipboard.writeText(shareUrl);
                toast.success(t("linkCopiedToClipboard"));
            } else {
                toast.error(t("failedToCopyLink"));
            }
            return;
        }

        let shareLink = "";

        switch (platform) {
            case "facebook":
                shareLink = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
                break;
            case "whatsapp":
                shareLink = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
                break;
            case "x":
                shareLink = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
                break;
        }

        if (shareLink) {
            window.open(shareLink, "_blank", "width=600,height=400,scrollbars=yes,resizable=yes");
        }
    };

    const socialButtons = [
        {
            id: "facebook",
            icon: FaFacebook,
            label: t("shareOnFacebook"),
            color: "bg-[#1877F2] hover:bg-[#166FE5]",
            onClick: () => handleShare("facebook"),
        },
        {
            id: "whatsapp",
            icon: FaWhatsapp,
            label: t("shareOnWhatsApp"),
            color: "bg-[#25D366] hover:bg-[#20BA5A]",
            onClick: () => handleShare("whatsapp"),
        },
        {
            id: "x",
            icon: FaX,
            label: t("shareOnX"),
            color: "bg-black hover:bg-gray-800",
            onClick: () => handleShare("x"),
        },
        {
            id: "instagram",
            icon: FaInstagram,
            label: t("shareOnInstagram"),
            color: "bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#FCB045] hover:from-[#6B2A94] hover:via-[#D11515] hover:to-[#D49A3A]",
            onClick: () => handleShare("instagram"),
        },
    ];

    const copyButton = {
        id: "copy",
        icon: copied ? FaCheck : FaCopy,
        label: copied ? t("copied") : t("copyLink"),
        color: copied ? "bg-green-500 hover:bg-green-600" : "bg-gray-600 hover:bg-gray-700",
        onClick: handleCopyLink,
    };

    return (
        <div className="fixed bottom-24 left-4 z-50">
            {/* Toggle Button */}
            {!isOpen && (
                <motion.button
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsOpen(true)}
                    className="bg-primary text-white p-4 rounded-full shadow-2xl hover:bg-primary/90 transition-colors duration-200 flex items-center justify-center"
                    aria-label={t("shareEvent")}
                >
                    <FaShareAlt size={24} />
                </motion.button>
            )}

            {/* Share Panel */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8, x: -20 }}
                        animate={{ opacity: 1, scale: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.8, x: -20 }}
                        transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        className="bg-white rounded-2xl shadow-2xl border-2 border-gray-200 p-4 min-w-[200px]"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-gray-200">
                            <div className="flex items-center gap-2">
                                <FaShareAlt className="text-primary" size={18} />
                                <h3 className="text-sm font-semibold text-gray-800">{t("shareEvent")}</h3>
                            </div>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="text-gray-500 hover:text-gray-700 transition-colors p-1 rounded-full hover:bg-gray-100"
                                aria-label={t("close")}
                            >
                                <FaTimes size={14} />
                            </button>
                        </div>

                        {/* Social Buttons */}
                        <div className="space-y-2">
                            {socialButtons.map((button, index) => {
                                const Icon = button.icon;
                                return (
                                    <motion.button
                                        key={button.id}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.1 }}
                                        onClick={button.onClick}
                                        className={`w-full flex items-center justify-center gap-3 px-4 py-3 rounded-lg ${button.color} text-white font-semibold transition-all duration-200 shadow-md hover:shadow-lg transform hover:scale-105`}
                                    >
                                        <Icon size={18} />
                                        <span className="text-sm">{button.label}</span>
                                    </motion.button>
                                );
                            })}

                            {/* Copy Link Button */}
                            <motion.button
                                initial={{ opacity: 0, x: -10 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: socialButtons.length * 0.1 }}
                                onClick={copyButton.onClick}
                                className={`w-full flex items-center justify-center gap-3 px-4 py-3 rounded-lg ${copyButton.color} text-white font-semibold transition-all duration-200 shadow-md hover:shadow-lg transform hover:scale-105`}
                            >
                                {copied ? (
                                    <FaCheck size={18} />
                                ) : (
                                    <FaCopy size={18} />
                                )}
                                <span className="text-sm">{copyButton.label}</span>
                            </motion.button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}


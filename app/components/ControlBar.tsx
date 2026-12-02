import { FaFileAlt, FaBookmark, FaRandom, FaExpand } from "react-icons/fa";
import { PiSpinnerBallFill } from "react-icons/pi";
import { useEffect, useCallback } from "react";
import { useEditAllSetting } from "../context/EditAllSettingContext";
import { useTranslations } from "next-intl";
import { useRouter, usePathname } from "next/navigation";

// Helper to detect iOS devices (iPhone, iPad, iPod)
const isIOS = (): boolean => {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
};

export default function ControlBar({
  startSpin,
  disabled,
  clickOnShuffle,
  wheelContainerRef,
}: {
  startSpin: () => void;
  disabled: boolean;
  clickOnShuffle: () => void;
  wheelContainerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { spinning, shuffled, isFullScreen, setIsFullScreen } = useEditAllSetting();
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();

  // Listen for fullscreen changes (for non-iOS devices)
  useEffect(() => {
    const handleFullscreenChange = () => {
      // Only update if not iOS (iOS uses fake fullscreen)
      if (!isIOS()) {
        setIsFullScreen(!!document.fullscreenElement);
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
    };
  }, [setIsFullScreen]);

  // Toggle fullscreen - handles both iOS (fake) and standard fullscreen
  const toggleFullScreen = useCallback(() => {
    if (isIOS()) {
      // iOS: Use fake fullscreen by toggling state (CSS handles the rest)
      setIsFullScreen(!isFullScreen);
    } else {
      // Non-iOS: Use standard Fullscreen API
      if (!document.fullscreenElement && wheelContainerRef.current) {
        wheelContainerRef.current
          .requestFullscreen()
          .then(() => {
            setIsFullScreen(true);
          })
          .catch((err) => {
            console.error("Failed to enter full screen:", err);
            // Fallback to fake fullscreen if API fails
            setIsFullScreen(true);
          });
      } else if (document.fullscreenElement) {
        document
          .exitFullscreen()
          .then(() => {
            setIsFullScreen(false);
          })
          .catch((err) => {
            console.error("Failed to exit full screen:", err);
            setIsFullScreen(false);
          });
      } else {
        // No fullscreen element but toggle requested - use fake fullscreen
        setIsFullScreen(!isFullScreen);
      }
    }
  }, [isFullScreen, setIsFullScreen, wheelContainerRef]);

  return (
    <div className={`flex justify-center items-center my-3 sm:my-5 ${isFullScreen ? 'hidden' : ''}`}>
      <div className="flex items-center gap-2 sm:gap-4 md:gap-6 bg-[#3A3941] px-2 sm:px-4 md:px-6 py-2 sm:py-3 rounded-full shadow-lg z-10">
        {/* New / Create Live Room */}
        <button 
          onClick={() => {
            const locale = pathname?.split('/')[1] || 'en';
            router.push(`/${locale}/live`);
          }}
          className="flex items-center gap-1 sm:gap-2 text-white hover:text-org transition w-[60px] sm:w-[80px] md:w-[96px] justify-center"
        >
          <FaFileAlt className="text-sm sm:text-base md:text-lg" />
          <span className="text-xs sm:text-sm font-medium hidden sm:inline">{t("new")}</span>
        </button>

        {/* Saved */}
        <button className="flex items-center gap-1 sm:gap-2 text-white hover:text-org transition w-[60px] sm:w-[80px] md:w-[96px] justify-center">
          <FaBookmark className="text-sm sm:text-base md:text-lg" />
          <span className="text-xs sm:text-sm font-medium hidden sm:inline">{t("saved")}</span>
        </button>

        {/* Spin Button - Highlighted */}
        <button
          className="flex flex-col items-center justify-center bg-[#E95E3E] text-white rounded-full w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 shadow-lg hover:bg-org transition duration-300 -mt-6 sm:-mt-7 md:-mt-8 z-10"
          onClick={startSpin}
          disabled={disabled || spinning || shuffled}
        >
          <PiSpinnerBallFill className="text-lg sm:text-xl md:text-2xl" />
          <span className="text-[10px] sm:text-xs font-bold mt-0.5 sm:mt-1">{t("spin")}</span>
        </button>

        {/* Shuffle */}
        <button
          onClick={() => {
            if (spinning || shuffled) return;
            clickOnShuffle();
          }}
          className="flex items-center gap-1 sm:gap-2 text-white hover:text-org transition w-[60px] sm:w-[80px] md:w-[96px] justify-center"
        >
          <FaRandom className="text-sm sm:text-base md:text-lg" />
          <span className="text-xs sm:text-sm font-medium hidden sm:inline">{t("shuffle")}</span>
        </button>

        {/* Full Screen */}
        <button
          onClick={toggleFullScreen}
          className="flex items-center gap-1 sm:gap-2 text-white hover:text-org transition w-[60px] sm:w-[80px] md:w-[96px] justify-center"
        >
          <FaExpand className="text-sm sm:text-base md:text-lg" />
          <span className="text-xs sm:text-sm font-medium hidden sm:inline">
            {isFullScreen ? t("exit") : t("fullScreen")}
          </span>
        </button>
      </div>
    </div>
  );
}

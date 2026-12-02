import React, { useMemo } from "react";
import Image from "next/image";
import { threeDWheelList, ThreeDWheelStandStyles, WheelSizeKey } from "../common/threeDWheelList";
import { wheelSizes } from "../common/data";

interface ThreeDWheelStandProps {
    appearanceActiveTab: string;
    threeDWheelSelect: string | null;
    premiumWheelSelect: string | null;
    selectedStand: string;
    wheelSize: string;
    hideWheelStand: boolean;
}

// Helper function to check if it's a size-specific stand styles object
const isSizeSpecificStandStyles = (style: any): style is ThreeDWheelStandStyles => {
    return style && typeof style === 'object' && (
        'small' in style ||
        'normal' in style ||
        'large' in style ||
        'extra large' in style ||
        'default' in style
    );
};

// Helper to calculate stand dimension (handles number, percentage string, or CSS value)
const calculateDimension = (value: number | string | undefined, defaultPercent: number, currentWheelSize: number): number => {
    if (value === undefined) {
        return currentWheelSize * defaultPercent;
    }
    if (typeof value === 'number') {
        return value;
    }
    if (typeof value === 'string') {
        if (value.endsWith('%')) {
            const percent = parseFloat(value);
            return currentWheelSize * (percent / 100);
        }
        const num = parseFloat(value);
        return isNaN(num) ? currentWheelSize * defaultPercent : num;
    }
    return currentWheelSize * defaultPercent;
};

export const ThreeDWheelStand: React.FC<ThreeDWheelStandProps> = ({
    appearanceActiveTab,
    threeDWheelSelect,
    premiumWheelSelect,
    selectedStand,
    wheelSize,
    hideWheelStand,
}) => {
    // Memoize wheel type checks (must be called before any early returns)
    const isThreeDWheel = useMemo(() =>
        appearanceActiveTab === "3D Wheel" && threeDWheelSelect,
        [appearanceActiveTab, threeDWheelSelect]
    );
    const isPremiumWheel = useMemo(() =>
        appearanceActiveTab === "premiumWheel" && premiumWheelSelect,
        [appearanceActiveTab, premiumWheelSelect]
    );

    // Memoize wheel data lookup
    const threeDWheelData = useMemo(() =>
        isThreeDWheel ? threeDWheelList.find((w) => w.id === threeDWheelSelect) : null,
        [isThreeDWheel, threeDWheelSelect]
    );

    // Memoize should show stand check
    const shouldShowStand = useMemo(() =>
        !isThreeDWheel || (threeDWheelData && threeDWheelData.hasStand),
        [isThreeDWheel, threeDWheelData]
    );

    // Memoize wheel size calculation
    const currentWheelSize = useMemo(() =>
        wheelSizes[wheelSize as keyof typeof wheelSizes] || wheelSizes.normal,
        [wheelSize]
    );

    // Memoize active stand style
    const activeStandStyle = useMemo(() => {
        if (!isThreeDWheel || !threeDWheelData) return undefined;

        const standStyleConfig = threeDWheelData.standStyle;
        if (!standStyleConfig) return undefined;

        if (isSizeSpecificStandStyles(standStyleConfig)) {
            // Size-specific stand styles: get style for current size, fallback to default or normal
            const sizeKey = wheelSize as WheelSizeKey;
            return standStyleConfig[sizeKey] ||
                standStyleConfig.default ||
                standStyleConfig.normal;
        } else {
            // Simple stand style object (backward compatible)
            return standStyleConfig;
        }
    }, [isThreeDWheel, threeDWheelData, wheelSize]);

    // Memoize stand dimensions
    const standWidth = useMemo(() =>
        calculateDimension(activeStandStyle?.width, 0.6, currentWheelSize),
        [activeStandStyle?.width, currentWheelSize]
    );
    const standHeight = useMemo(() =>
        calculateDimension(activeStandStyle?.height, 0.4, currentWheelSize),
        [activeStandStyle?.height, currentWheelSize]
    );

    // Memoize bottom offset
    const bottomOffset = useMemo(() => {
        if (activeStandStyle?.bottom !== undefined) {
            return activeStandStyle.bottom;
        }
        const defaultBottomPercent = isPremiumWheel ? 0.234 : 0.28;
        return `-${currentWheelSize * defaultBottomPercent}px`;
    }, [activeStandStyle?.bottom, isPremiumWheel, currentWheelSize]);

    // Memoize stand image style
    const standImageStyle = useMemo<React.CSSProperties>(() => {
        const style: React.CSSProperties = {
            width: `${standWidth}px`,
            ...(activeStandStyle?.top !== undefined && { top: activeStandStyle.top }),
            ...(activeStandStyle?.left !== undefined && { left: activeStandStyle.left }),
            ...(activeStandStyle?.right !== undefined && { right: activeStandStyle.right }),
            ...(typeof bottomOffset === 'string' ? { bottom: bottomOffset } : { bottom: `${bottomOffset}px` }),
            ...(activeStandStyle?.opacity !== undefined && { opacity: activeStandStyle.opacity }),
        };

        // Apply scale transform if provided
        if (activeStandStyle?.scale !== undefined) {
            style.transform = `scale(${activeStandStyle.scale})`;
        }

        return style;
    }, [standWidth, activeStandStyle, bottomOffset]);

    // Memoize image source
    const imageSrc = useMemo(() =>
        isThreeDWheel
            ? `/wheel/3d/${threeDWheelSelect}/stand.webp`
            : `/wheel/premium/${selectedStand}`,
        [isThreeDWheel, threeDWheelSelect, selectedStand]
    );

    // Early return checks (after all hooks)
    if (appearanceActiveTab === "basicWheel" || hideWheelStand) {
        return null;
    }

    if (!shouldShowStand) return null;

    return (
        <div className="flex justify-center">
            <Image
                src={imageSrc}
                width={standWidth}
                height={standHeight}
                alt="stand"
                style={standImageStyle}
                className="absolute mx-auto contain object-bottom z-[5] h-auto"
            />
        </div>
    );
};


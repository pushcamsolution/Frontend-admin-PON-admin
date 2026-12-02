import React, { useMemo } from "react";
import Image from "next/image";
import { threeDWheelList, ThreeDWheelArrowStyles, WheelSizeKey } from "../common/threeDWheelList";
import { segmentWheelColorSchemes } from "../common/segmentWheelColors";
import { arrowWidth } from "../common/data";

type ArrowPosition = "3" | "6" | "9" | "12";

interface ThreeDWheelArrowProps {
    appearanceActiveTab: string;
    threeDWheelSelect: string | null;
    basicWheelArrowSelection: string;
    selectedArrow: string;
    arrowPosition: string;
    wheelSize: string;
}

const defaultArrowPositions: Record<ArrowPosition, React.CSSProperties> = {
    "3": {
        right: "-20px",
        top: "50%",
        transform: "translateY(-50%)"
    },
    "6": {
        bottom: "-30px",
        left: "50%",
        transform: "translateX(-50%)"
    },
    "9": {
        left: "-20px",
        top: "50%",
        transform: "translateY(-50%)"
    },
    "12": {
        top: "-30px",
        left: "50%",
        transform: "translateX(-50%)"
    }
};

// Helper function to check if it's a size-specific arrow styles object
const isSizeSpecificArrowStyles = (style: any): style is ThreeDWheelArrowStyles => {
    return style && typeof style === 'object' && (
        'small' in style ||
        'normal' in style ||
        'large' in style ||
        'extra large' in style ||
        'default' in style
    );
};

export const ThreeDWheelArrow: React.FC<ThreeDWheelArrowProps> = ({
    appearanceActiveTab,
    threeDWheelSelect,
    basicWheelArrowSelection,
    selectedArrow,
    arrowPosition,
    wheelSize,
}) => {
    // Memoize arrow style object calculation
    const arrowStyleObj = useMemo(() => {
        const arrowPosKey = arrowPosition as ArrowPosition;

        // Check if it's a 3D wheel and get arrow style configuration
        if (appearanceActiveTab === "3D Wheel" && threeDWheelSelect) {
            // Get wheel configuration
            const wheelConfig = threeDWheelList.find((w) => w.id === threeDWheelSelect);
            const arrowStyleConfig = wheelConfig?.arrowStyle;

            // Get the appropriate arrow style based on wheel size
            let activeArrowStyle;
            if (arrowStyleConfig) {
                if (isSizeSpecificArrowStyles(arrowStyleConfig)) {
                    // Size-specific arrow styles: get style for current size, fallback to default or normal
                    const sizeKey = wheelSize as WheelSizeKey;
                    activeArrowStyle = arrowStyleConfig[sizeKey] ||
                        arrowStyleConfig.default ||
                        arrowStyleConfig.normal;
                } else {
                    // Simple arrow style object (backward compatible)
                    activeArrowStyle = arrowStyleConfig;
                }
            }

            // Start with segment wheel color scheme arrow position if available
            const baseStyle = segmentWheelColorSchemes?.[threeDWheelSelect as keyof typeof segmentWheelColorSchemes]?.arrowPosition?.[arrowPosKey] || defaultArrowPositions[arrowPosKey] || defaultArrowPositions["12"];
            const styleObj: React.CSSProperties = { ...baseStyle };

            // Apply arrow style properties from configuration (overrides defaults)
            if (activeArrowStyle) {
                if (activeArrowStyle.width !== undefined) {
                    styleObj.width = activeArrowStyle.width;
                }
                if (activeArrowStyle.height !== undefined) {
                    styleObj.height = activeArrowStyle.height;
                }
                if (activeArrowStyle.top !== undefined) {
                    styleObj.top = activeArrowStyle.top;
                }
                if (activeArrowStyle.left !== undefined) {
                    styleObj.left = activeArrowStyle.left;
                }
                if (activeArrowStyle.right !== undefined) {
                    styleObj.right = activeArrowStyle.right;
                }
                if (activeArrowStyle.bottom !== undefined) {
                    styleObj.bottom = activeArrowStyle.bottom;
                }
            } else {
                // Fallback to default arrow width if no arrow style config
                styleObj.width = arrowWidth?.[wheelSize as keyof typeof arrowWidth];
            }

            return styleObj;
        } else {
            const styleObj: React.CSSProperties = { ...(defaultArrowPositions[arrowPosKey] || defaultArrowPositions["12"]) };
            styleObj.width = arrowWidth?.[wheelSize as keyof typeof arrowWidth];
            return styleObj;
        }
    }, [appearanceActiveTab, threeDWheelSelect, arrowPosition, wheelSize]);

    // Memoize arrow image source
    const arrowSrc = useMemo(() => {
        if (appearanceActiveTab === "basicWheel") {
            return `/wheel/arrow/${basicWheelArrowSelection}`;
        }
        if (appearanceActiveTab === "3D Wheel" && threeDWheelSelect) {
            return `/wheel/3d/${threeDWheelSelect}/needle.webp`;
        }
        return `/wheel/premium/${selectedArrow}`;
    }, [appearanceActiveTab, threeDWheelSelect, basicWheelArrowSelection, selectedArrow]);

    // Memoize rotation class based on arrow position
    const rotationClass = useMemo(() => {
        switch (arrowPosition) {
            case "3":
                return "rotate-[90deg]";
            case "6":
                return "rotate-[180deg]";
            case "9":
                return "rotate-[270deg]";
            default:
                return "rotate-[0deg]";
        }
    }, [arrowPosition]);

    // Helper to extract numeric value for Image component props
    const getNumericValue = (value: string | number | undefined, fallback: number): number => {
        if (value === undefined) return fallback;
        if (typeof value === 'number') return value;
        if (typeof value === 'string') {
            const num = parseInt(value);
            return isNaN(num) ? fallback : num;
        }
        return fallback;
    };

    const arrowWidthNum = getNumericValue(
        arrowStyleObj.width as string | number | undefined,
        arrowWidth?.[wheelSize as keyof typeof arrowWidth] || 40
    );
    const arrowHeightNum = arrowStyleObj.height
        ? getNumericValue(arrowStyleObj.height as string | number | undefined, arrowWidthNum)
        : arrowWidthNum;

    return (
        <div
            className="absolute z-50 pointer-events-none"
            style={{ ...arrowStyleObj }}
        >
            <Image
                src={arrowSrc}
                width={arrowWidthNum}
                height={arrowHeightNum}
                alt="pointer"
                className={rotationClass}
            />
        </div>
    );
};


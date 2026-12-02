import React, { useMemo } from "react";
import Image from "next/image";
import { threeDWheelList, ThreeDWheelBackgroundStyles, WheelSizeKey } from "../common/threeDWheelList";
import { wheelSizes } from "../common/data";

interface ThreeDWheelBackgroundProps {
    threeDWheelSelect: string;
    wheelSize: string;
}

// Helper function to check if it's a size-specific styles object
const isSizeSpecificStyles = (style: any): style is ThreeDWheelBackgroundStyles => {
    return style && typeof style === 'object' && (
        'small' in style ||
        'normal' in style ||
        'large' in style ||
        'extra large' in style ||
        'default' in style
    );
};

export const ThreeDWheelBackground: React.FC<ThreeDWheelBackgroundProps> = ({
    threeDWheelSelect,
    wheelSize,
}) => {
    // Memoize wheel size calculations
    const currentWheelSize = useMemo(() =>
        wheelSizes[wheelSize as keyof typeof wheelSizes] || wheelSizes.normal,
        [wheelSize]
    );
    const normalWheelSize = wheelSizes.normal;

    // Memoize wheel configuration lookup
    const wheelConfig = useMemo(() =>
        threeDWheelList.find((w) => w.id === threeDWheelSelect),
        [threeDWheelSelect]
    );

    // Memoize active style calculation
    const activeStyle = useMemo(() => {
        const backgroundStyleConfig = wheelConfig?.backgroundStyle;
        if (!backgroundStyleConfig) return undefined;

        if (isSizeSpecificStyles(backgroundStyleConfig)) {
            // Size-specific styles: get style for current size, fallback to default or normal
            const sizeKey = wheelSize as WheelSizeKey;
            return backgroundStyleConfig[sizeKey] ||
                backgroundStyleConfig.default ||
                backgroundStyleConfig.normal;
        } else {
            // Simple style object (backward compatible)
            return backgroundStyleConfig;
        }
    }, [wheelConfig, wheelSize]);

    // Memoize scale calculation
    const dynamicScale = useMemo(() => {
        const backgroundStyleConfig = wheelConfig?.backgroundStyle;
        const isSizeSpecific = backgroundStyleConfig && isSizeSpecificStyles(backgroundStyleConfig);
        const baseScale = activeStyle?.scale ?? 1.5;

        // For size-specific styles, use the scale directly (absolute)
        // For simple styles, calculate scale proportionally based on wheel size
        return isSizeSpecific
            ? baseScale
            : baseScale * (currentWheelSize / normalWheelSize);
    }, [wheelConfig, activeStyle, currentWheelSize, normalWheelSize]);

    // Memoize image style
    const imageStyle = useMemo<React.CSSProperties>(() => {
        const transformParts = [`scale(${dynamicScale})`];
        if (activeStyle?.position?.x || activeStyle?.position?.y) {
            const x = activeStyle.position.x ?? 0;
            const y = activeStyle.position.y ?? 0;
            transformParts.push(`translate(${x}px, ${y}px)`);
        }

        return {
            transform: transformParts.join(' '),
            transformOrigin: activeStyle?.transformOrigin ?? 'center center',
            opacity: activeStyle?.opacity ?? 1,
        };
    }, [dynamicScale, activeStyle]);

    // Memoize container style
    const containerStyle = useMemo<React.CSSProperties>(() => ({
        width: `${currentWheelSize}px`,
        height: `${currentWheelSize}px`,
        ...(activeStyle?.top !== undefined && { top: activeStyle.top }),
        ...(activeStyle?.left !== undefined && { left: activeStyle.left }),
        ...(activeStyle?.right !== undefined && { right: activeStyle.right }),
        ...(activeStyle?.bottom !== undefined && { bottom: activeStyle.bottom }),
    }), [currentWheelSize, activeStyle]);

    // Memoize image source
    const imageSrc = useMemo(() =>
        `/wheel/3d/${threeDWheelSelect}/background.webp`,
        [threeDWheelSelect]
    );

    return (
        <div
            className="absolute z-0 hidden lg:block"
            style={containerStyle}
        >
            <Image
                key={`background-${threeDWheelSelect}`}
                src={imageSrc}
                width={currentWheelSize}
                height={currentWheelSize}
                alt="3D wheel background"
                className="w-full"
                style={imageStyle}
                onLoad={(e) => {
                    // Reset display style when image loads successfully
                    e.currentTarget.style.display = '';
                }}
                onError={(e) => {
                    // Hide the image if it fails to load (for wheels without backgrounds)
                    e.currentTarget.style.display = 'none';
                }}
            />
        </div>
    );
};


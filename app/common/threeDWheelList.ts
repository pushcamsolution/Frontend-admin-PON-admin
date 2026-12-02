export type WheelSizeKey = "small" | "normal" | "large" | "extra large";

export interface ThreeDWheelBackgroundStyle {
    scale?: number; // Base scale multiplier (default: 1.5)
    opacity?: number; // Background opacity (0-1, default: 1)
    top?: string; // Vertical offset in pixels
    left?: string; // Horizontal offset in pixels
    bottom?: string; // Vertical offset in pixels
    right?: string; // Horizontal offset in pixels
    position?: {
        x?: number; // Horizontal offset in pixels
        y?: number; // Vertical offset in pixels
    };
    transformOrigin?: string; // CSS transform-origin (default: "center center")
}

export interface ThreeDWheelBackgroundStyles {
    // Size-specific styles
    small?: ThreeDWheelBackgroundStyle;
    normal?: ThreeDWheelBackgroundStyle;
    large?: ThreeDWheelBackgroundStyle;
    "extra large"?: ThreeDWheelBackgroundStyle;
    // Fallback style for all sizes (if size-specific not provided)
    default?: ThreeDWheelBackgroundStyle;
}

export interface ThreeDWheelArrowStyle {
    width?: number | string; // Arrow width in pixels or CSS value
    height?: number | string; // Arrow height in pixels or CSS value
    top?: string; // Vertical position from top
    left?: string; // Horizontal position from left
    right?: string; // Horizontal position from right
    bottom?: string; // Vertical position from bottom
}

export interface ThreeDWheelArrowStyles {
    // Size-specific arrow styles
    small?: ThreeDWheelArrowStyle;
    normal?: ThreeDWheelArrowStyle;
    large?: ThreeDWheelArrowStyle;
    "extra large"?: ThreeDWheelArrowStyle;
    // Fallback arrow style for all sizes (if size-specific not provided)
    default?: ThreeDWheelArrowStyle;
}

export interface ThreeDWheelStandStyle {
    width?: number | string; // Stand width in pixels, percentage, or CSS value (default: 60% of wheel size)
    height?: number | string; // Stand height in pixels, percentage, or CSS value (default: 40% of wheel size)
    top?: string; // Vertical position from top
    left?: string; // Horizontal position from left
    right?: string; // Horizontal position from right
    bottom?: string; // Vertical position from bottom (default: -28% of wheel size for 3D)
    scale?: number; // Scale multiplier for the stand
    opacity?: number; // Stand opacity (0-1, default: 1)
}

export interface ThreeDWheelStandStyles {
    // Size-specific stand styles
    small?: ThreeDWheelStandStyle;
    normal?: ThreeDWheelStandStyle;
    large?: ThreeDWheelStandStyle;
    "extra large"?: ThreeDWheelStandStyle;
    // Fallback stand style for all sizes (if size-specific not provided)
    default?: ThreeDWheelStandStyle;
}

export interface ThreeDWheel {
    id: string;
    name: string;
    description: string;
    thumbnail: string;
    hasStand: boolean;
    // Support both single style (backward compatible) and size-specific styles
    backgroundStyle?: ThreeDWheelBackgroundStyle | ThreeDWheelBackgroundStyles;
    // Support both single arrow style (backward compatible) and size-specific arrow styles
    arrowStyle?: ThreeDWheelArrowStyle | ThreeDWheelArrowStyles;
    // Support both single stand style (backward compatible) and size-specific stand styles
    standStyle?: ThreeDWheelStandStyle | ThreeDWheelStandStyles;
}

export const threeDWheelList: ThreeDWheel[] = [
    {
        id: "american",
        name: "American",
        description: "Patriotic American themed 3D wheel",
        thumbnail: "/wheel/3d/american/thumb.jpeg",
        hasStand: true,
        // Example: Size-specific styles
        backgroundStyle: {
            small: {
                scale: 1.2,
                opacity: 1,
                transformOrigin: "center center",
            },
            normal: {
                scale: 1.5,
                opacity: 1,
                transformOrigin: "center center",
            },
            large: {
                scale: 1.8,
                opacity: 1,
                transformOrigin: "center center",
            },
            "extra large": {
                scale: 2.4,
                opacity: 1,
                transformOrigin: "center center",
            },
        },
    },
    {
        id: "barbie",
        name: "Barbie",
        description: "Pink and glamorous Barbie themed 3D wheel",
        thumbnail: "/wheel/3d/barbie/thumb.jpeg",
        hasStand: false,
        // Example: Simple style (applies to all sizes, backward compatible)
        backgroundStyle: {
            small: {
                scale: 2.4,
                opacity: 1,
                transformOrigin: "center center",
            },
            normal: {
                scale: 2.4,
                opacity: 1,
                transformOrigin: "center center",
            },
            large: {
                scale: 2.4,
                opacity: 1,
                transformOrigin: "center center",
            },
            "extra large": {
                scale: 2.4,
                opacity: 1,
                transformOrigin: "center center",
            },
        },
    },
    {
        id: "casino",
        name: "Casino",
        description: "Luxurious casino themed 3D wheel",
        thumbnail: "/wheel/3d/casino/thumb.jpeg",
        hasStand: true,
        backgroundStyle: {
            small: {
                scale: 1.6,
                top: "-10px",
                opacity: 1,
                transformOrigin: "center center",
            },
            normal: {
                scale: 1.6,
                top: "-10px",
                opacity: 1,
                transformOrigin: "center center",
            },
            large: {
                scale: 1.6,
                top: "-10px",
                opacity: 1,
                transformOrigin: "center center",
            },
            "extra large": {
                scale: 1.6,
                top: "-15px",
                opacity: 1,
                transformOrigin: "center center",
            },
        },
    },
    {
        id: "christmas",
        name: "Christmas",
        description: "Festive Christmas themed 3D wheel",
        thumbnail: "/wheel/3d/christmas/thumb.jpeg",
        hasStand: true,
        backgroundStyle: {
            small: {
                scale: 1.7,
                bottom: "-30px",
                opacity: 1,
                transformOrigin: "center center",
            },
            normal: {
                scale: 1.7,
                bottom: "-30px",
                opacity: 1,
                transformOrigin: "center center",
            },
            large: {
                scale: 1.7,
                bottom: "-30px",
                opacity: 1,
                transformOrigin: "center center",
            },
            "extra large": {
                scale: 1.7,
                bottom: "-30px",
                opacity: 1,
                transformOrigin: "center center",
            },
        },
    },
    {
        id: "desert",
        name: "Desert",
        description: "Warm desert themed 3D wheel",
        thumbnail: "/wheel/3d/desert/thumb.jpeg",
        hasStand: true,
        backgroundStyle: {
            small: {
                scale: 1.38,
                // top: "-10px",
                opacity: 1,
                transformOrigin: "center center",
            },
            normal: {
                scale: 1.38,
                opacity: 1,
                transformOrigin: "center center",
            },
            large: {
                scale: 1.38,
                opacity: 1,
                transformOrigin: "center center",
            },
            "extra large": {
                scale: 1.38,
                opacity: 1,
                transformOrigin: "center center",
            },
        },
        arrowStyle: {
            small: {
                width: 12,
                right: "20px",
            },
            normal: {
                width: 15,
                right: "25px",
            },
            large: {
                width: 23,
                right: "30px",
            },
            "extra large": {
                width: 28,
                right: "35px",
            },
        },
        standStyle: {
            small: {
                bottom: "-35%", // Adjusted bottom position
            },
            normal: {
                bottom: "-35%",
            },
            large: {
                bottom: "-35%",
            },
            "extra large": {
                bottom: "-35%",
            },
        },
    },
    {
        id: "kids",
        name: "Kids",
        description: "Colorful and fun kids themed 3D wheel",
        thumbnail: "/wheel/3d/kids/thumb.jpeg",
        hasStand: true,
        backgroundStyle: {
            small: {
                scale: 1.37,
                top: "-50px",
                opacity: 1,
                transformOrigin: "center center",
            },
            normal: {
                scale: 1.37,
                top: "-70px",
                opacity: 1,
                transformOrigin: "center center",
            },
            large: {
                scale: 1.37,
                top: "-70px",
                opacity: 1,
                transformOrigin: "center center",
            },
            "extra large": {
                scale: 1.37,
                top: "-90px",
                opacity: 1,
                transformOrigin: "center center",
            },
        },
        arrowStyle: {
            small: {
                width: 15,
                right: "20px",
            },
            normal: {
                width: 18,
                right: "25px",
            },
            large: {
                width: 23,
                right: "30px",
            },
            "extra large": {
                width: 28,
                right: "35px",
            },
        },
    },
    {
        id: "newyork",
        name: "New York",
        description: "Urban New York themed 3D wheel",
        thumbnail: "/wheel/3d/newyork/thumb.jpeg",
        hasStand: true,
        backgroundStyle: {
            small: {
                scale: 1.4,
                top: "-150px",
                opacity: 1,
                transformOrigin: "center center",
            },
            normal: {
                scale: 1.4,
                top: "-200px",
                opacity: 1,
                transformOrigin: "center center",
            },
            large: {
                scale: 1.4,
                top: "-230px",
                opacity: 1,
                transformOrigin: "center center",
            },
            "extra large": {
                scale: 1.4,
                top: "-250px",
                opacity: 1,
                transformOrigin: "center center",
            },
        },
        standStyle: {
            small: {
                bottom: "-20%", // Adjusted bottom position
            },
            normal: {
                bottom: "-20%",
            },
            large: {
                bottom: "-20%",
            },
            "extra large": {
                bottom: "-20%",
            },
        },
    },
    {
        id: "rockstar",
        name: "Rockstar",
        description: "Edgy rockstar themed 3D wheel",
        thumbnail: "/wheel/3d/rockstar/thumb.jpeg",
        hasStand: true,
        backgroundStyle: {
            small: {
                scale: 1.7,
                opacity: 1,
                transformOrigin: "center center",
            },
            normal: {
                scale: 1.7,
                opacity: 1,
                transformOrigin: "center center",
            },
            large: {
                scale: 1.7,
                opacity: 1,
                transformOrigin: "center center",
            },
            "extra large": {
                scale: 1.7,
                opacity: 1,
                transformOrigin: "center center",
            },
        },
        // Example: Stand style configuration for rockstar wheel
        standStyle: {
            small: {
                bottom: "-25%", // Adjusted bottom position
            },
            normal: {
                bottom: "-25%",
            },
            large: {
                bottom: "-25%",
            },
            "extra large": {
                bottom: "-26%",
            },
        },
    },
    {
        id: "rolex",
        name: "Rolex",
        description: "Luxury Rolex themed 3D wheel",
        thumbnail: "/wheel/3d/rolex/thumb.jpeg",
        hasStand: false,
        backgroundStyle: {
            small: {
                scale: 1.4,
                top: "-5%",
                right: "-5%",
                opacity: 1,
                transformOrigin: "center center",
            },
            normal: {
                scale: 1.4,
                top: "-5%",
                right: "-5%",
                opacity: 1,
                transformOrigin: "center center",
            },
            large: {
                scale: 1.4,
                top: "-5%",
                right: "-5%",
                opacity: 1,
                transformOrigin: "center center",
            },
            "extra large": {
                scale: 1.4,
                top: "-5%",
                right: "-5%",
                opacity: 1,
                transformOrigin: "center center",
            },
        },
    },
];

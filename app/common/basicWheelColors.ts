export const basicWheelPalettes = [
    [
        { fill: "#ed2881", color: "#ffffff" },
        { fill: "#944997", color: "#ffffff" },
        { fill: "#4bb9ea", color: "#000000" },
        { fill: "#6fc061", color: "#000000" },
        { fill: "#faed49", color: "#000000" },
        { fill: "#f0494a", color: "#ffffff" },
    ],
    [
        { fill: "#FB320D", color: "#ffffff" },
        { fill: "#810BE3", color: "#ffffff" },
        { fill: "#FF0099", color: "#ffffff" },
        { fill: "#00B3FA", color: "#000000" },
        { fill: "#14E30B", color: "#000000" },
        { fill: "#FFCB00", color: "#000000" },
    ],
    [
        { fill: "#10A19D", color: "#ffffff" },
        { fill: "#540375", color: "#ffffff" },
        { fill: "#FF0000", color: "#ffffff" },
        { fill: "#FF7000", color: "#ffffff" },
        { fill: "#FFBF00", color: "#000000" },
        { fill: "#FAFF00", color: "#000000" },
    ],
    [
        { fill: "#86F877", color: "#000000" },
        { fill: "#78B0F8", color: "#000000" },
        { fill: "#C778F8", color: "#000000" },
        { fill: "#F8787F", color: "#000000" },
        { fill: "#F8BD78", color: "#000000" },
        { fill: "#EDF878", color: "#000000" },
    ],
    [
        { fill: "#1B95AB", color: "#ffffff" },
        { fill: "#40DCF7", color: "#000000" },
        { fill: "#CF4DCE", color: "#ffffff" },
        { fill: "#F7E228", color: "#000000" },
        { fill: "#C5B107", color: "#ffffff" },
        { fill: "#7E741B", color: "#ffffff" },
    ],
    [
        { fill: "#000000", color: "#ffffff" },
        { fill: "#86003C", color: "#ffffff" },
        { fill: "#F50072", color: "#ffffff" },
        { fill: "#FF3392", color: "#ffffff" },
        { fill: "#FFA3B4", color: "#000000" },
        { fill: "#F7D4DA", color: "#000000" },
    ],
    [
        { fill: "#DC0000", color: "#ffffff" },
        { fill: "#850000", color: "#ffffff" },
        { fill: "#FFCC66", color: "#000000" },
        { fill: "#FFE099", color: "#000000" },
        { fill: "#8DCBE6", color: "#000000" },
        { fill: "#E3F6FF", color: "#000000" },
    ],
];

export const getBasicWheelColors = (
    paletteIndex: number,
    customColors?: Array<{ fill: string; color: string }> | null
) => {
    const basePalette = basicWheelPalettes[paletteIndex] || basicWheelPalettes[0];

    // If custom colors are provided, use them; otherwise use base palette
    if (customColors && customColors.length > 0) {
        return customColors;
    }

    return basePalette;
};

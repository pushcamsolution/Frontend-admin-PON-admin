export const premiumWheelColorSchemes = {
    "black-ping": {
        segments: [
            { fill: ["#ff00c2", "#ff00b7"], color: "#ffffff" },
            { fill: ["#000"], color: "#ff00b7" },
        ]
    }, // Black and Pink
    "black-red": {
        segments: [
            { fill: ["#ec1a15", "#a1070e"], color: "#ffffff" },
            { fill: ["#000"], color: "#ec1a15" },
        ]
    }, // Black and Red
    "black-white": {
        segments: [
            { fill: ["#000"], color: "#fff" },
            { fill: ["#fff"], color: "#000000" },
        ]
    }, // Black and White
    "black": {
        segments: [
            { fill: ["#323030", "#323030"], color: "#ccc" },
            { fill: ["#000", "#000"], color: "#fff" },
        ]
    }, // Pure Black with darker shade
    "blue": {
        segments: [
            { fill: ["#000000", "#000"], color: "#ffffff" },
            { fill: ["#6e91d2", "#0f4eb6"], color: "#000000" },
        ]
    }, // Blue variations
    "green-yellow": {
        segments: [
            { fill: ["#ffce58", "#ffbf4a"], color: "#188824" },
            { fill: ["#4ea32b", "#188824"], color: "#ffbf4a" },
        ]
    }, // Green and Yellow
    "pink": {
        segments: [
            { fill: ["#f5669d", "#ec4488"], color: "#000a" },
            { fill: ["#f7bfdb", "#f5abd0"], color: "#ec4488" },
            { fill: ["#ef93bc", "#ed77ab"], color: "#000a" },
        ]
    }, // Pink variations
    "purple-pink": {
        segments: [
            { fill: ["#9a14ab", "#810c99"], color: "#000a" },
            { fill: ["#ed90d0", "#e974c5"], color: "#810c99" },
        ]
    }, // Purple and Pink
    "purple": {
        segments: [
            { fill: ["#da349e", "#ca147d"], color: "#000a" },
            { fill: ["#fdd9f3", "#feceee"], color: "#ca147d" },
            { fill: ["#f1aee1", "#efa3dd"], color: "#000a" },
            { fill: ["#d6abce", "#d5a8c9"], color: "#000a" },
        ]
    }, // Purple variations
    "red-gold": {
        segments: [
            { fill: ["#ff2317", "#e20b0f"], color: "#fae4d5" },
            { fill: ["#fffffd", "#ffe9b8"], color: "#ed1c25" },
        ]
    }, // Red and Gold
    "red-peach-blue": {
        segments: [
            { fill: ["#d73e27", "#ce201f"], color: "#000a" },
            { fill: ["#fa9159", "#fa754d"], color: "#000a" },
            { fill: ["#6166ab", "#40479c"], color: "#000a" },
        ]
    }, // Red, Peach, Blue
    "red": {
        segments: [
            { fill: ["#bf2111", "#980d0e"], color: "#000" },
            { fill: ["#ea190d", "#de0a09"], color: "#000" },
        ]
    }, // Red variations
    "white-blue": {
        segments: [
            { fill: ["#4997cc", "#2086cb"], color: "#0008" },
            { fill: ["#fff", "#fff"], color: "#000" },
        ]
    }, // White and Blue
    "white-purple": {
        segments: [
            { fill: ["#9f84b9", "#644095"], color: "#fff" },
            { fill: ["#fff", "#fff"], color: "#644095" },
        ]
    }, // White and Purple
    "yellow": {
        segments: [
            { fill: ["#ffce10", "#ffb30c"], color: "#000" },
            { fill: ["#000", "#000"], color: "#ffce10" },
        ]
    }, // Yellow variations
};

export const getPremiumWheelColors = (wheelId: string) => {
    return premiumWheelColorSchemes[wheelId as keyof typeof premiumWheelColorSchemes] || {
        segments: [
            { fill: ["#000000", "#000"], color: "#ffffff" },
            { fill: ["#6e91d2", "#0f4eb6"], color: "#000000" },
        ]
    };
};

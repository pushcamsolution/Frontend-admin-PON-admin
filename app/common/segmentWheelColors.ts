export const segmentWheelColorSchemes = {
    "american": {
        segments: [
            { fill: ["#9c4f58", "#925057"], color: "#fff" },
            { fill: ["#fff", "#fff"], color: "#3a3837" },
        ],
        arrowPosition: {
            3: {
                right: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            6: {
                bottom: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            },
            9: {
                left: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            12: {
                top: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            }
        }
    }, // Red and Green
    "barbie": {
        segments: [
            { fill: ["#c588b5", "#b77aab"], color: "#fff" },
            { fill: ["#fff", "#fff"], color: "#2e2d2d" },
        ],
        arrowPosition: {
            3: {
                right: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            6: {
                bottom: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            },
            9: {
                left: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            12: {
                top: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            }
        }
    }, // Blue and Yellow
    "casino": {
        segments: [
            { fill: ["#2e2d2d", "#3a3938"], color: "#fff" },
            { fill: ["#9e2e29", "#bc3e3c"], color: "#2e2d2d" },
        ],
        arrowPosition: {
            3: {
                right: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            6: {
                bottom: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            },
            9: {
                left: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            12: {
                top: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            }
        }
    }, // Magenta and Cyan
    "christmas": {
        segments: [
            { fill: ["#be2725", "#b43331"], color: "#fff" },
            { fill: ["#fff", "#fff"], color: "#3a3837" },
        ],
        arrowPosition: {
            3: {
                right: "-40px",
                top: "45%",
                transform: "translateY(-45%)"
            },
            6: {
                bottom: "-70px",
                left: "55%",
                transform: "translateX(-55%)"
            },
            9: {
                left: "-40px",
                top: "55%",
                transform: "translateY(-55%)"
            },
            12: {
                top: "-70px",
                left: "45%",
                transform: "translateX(-45%)"
            }
        }
    }, // Orange and Purple
    "desert": {
        segments: [
            { fill: ["#5c3b36", "#63413f"], color: "#fff" },
            { fill: ["#fff", "#fff"], color: "#2e2d2d" },
        ],
        arrowPosition: {
            3: {
                right: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            6: {
                bottom: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            },
            9: {
                left: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            12: {
                top: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            }
        }
    }, // Pink and Lime
    "kids": {
        segments: [
            { fill: ["#99a3c4", "#96a0c6"], color: "#fff" },
            { fill: ["#fff", "#fff"], color: "#2e2d2d" },
        ],
        arrowPosition: {
            3: {
                right: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            6: {
                bottom: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            },
            9: {
                left: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            12: {
                top: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            }
        }
    }, // Light Blue and Orange
    "newyork": {
        segments: [
            { fill: ["#d6a22d", "#d2aa39"], color: "#fff" },
            { fill: ["#fff", "#fff"], color: "#2e2d2d" },
        ],
        arrowPosition: {
            3: {
                right: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            6: {
                bottom: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            },
            9: {
                left: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            12: {
                top: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            }
        }
    }, // Purple and Teal
    "rockstar": {
        segments: [
            { fill: ["#6a5973", "#65516b"], color: "#fff" },
            { fill: ["#cfcfcf", "#fff"], color: "#2e2d2d" },
        ],
        arrowPosition: {
            3: {
                right: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            6: {
                bottom: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            },
            9: {
                left: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            12: {
                top: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            }
        }
    }, // Red, Green, Blue
    "rolex": {
        segments: [
            { fill: ["#84744a", "#a59b6a"], color: "#fff" },
            { fill: ["#fff", "#fff"], color: "#3a3837" },
        ],
        arrowPosition: {
            3: {
                right: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            6: {
                bottom: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            },
            9: {
                left: "-20px",
                top: "50%",
                transform: "translateY(-50%)"
            },
            12: {
                top: "-30px",
                left: "50%",
                transform: "translateX(-50%)"
            }
        }
    }, // Orange, Light Green, Light Purple
};

export const getSegmentWheelColors = (wheelId: string) => {
    return segmentWheelColorSchemes[wheelId as keyof typeof segmentWheelColorSchemes] || {
        segments: [
            { fill: ["#ff0000", "#cc0000"], color: "#ffffff" },
            { fill: ["#00ff00", "#00cc00"], color: "#000000" },
        ]
    };
};

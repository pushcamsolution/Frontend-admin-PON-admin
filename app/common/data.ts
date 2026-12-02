export const colors = ["#ffffff", "#3c92cc"];

export const wheelSizes = {
    small: 400,
    normal: 500,
    large: 600,
    "extra large": 800,
};

export const arrowWidth = {
    small: 40,
    normal: 40,
    large: 50,
    "extra large": 60,
}

// export const participants = [
//     "1",
//     "2",
//     "3",
//     "4",
//     "5",
//     "6",
//     "7",
//     "8",
//     "9",
//     "10",
//     "11",
//     "12",
//     "13",
//     "14",
//     "15",
//     "16",
//     "17",
//     "18",
//     "19",
//     "20",
//     "21",
//     "22",
//     "23",
//     "24",
//     "25",
//     "26",
//     // "27",
//     // "28",
//     // "29",
//     // "30",
//     // "31",
//     // "32",
//     // "33",
//     // "34",
//     // "35",
//     // "36",
//     // "37",
//     // "38",
//     // "39",
//     // "40",
//     // "41",
//     // "42",
//     // "43",
//     // "44",
//     // "45",
//     // "46",
//     // "47",
//     // "48",
//     // "49",
//     // "50",
// ];
export const participantsName = [
    "Noah",
    "Liam",
    "Olivia",
    "Henry",
    "Emma",
    "William",
];

export const initialWheelData = {
    "duringSpinSettings": {
        "spinTime": 5,
        "shuffleTime": 5,
        "speed": "medium",
        "shuffleBeforeSpin": false,
        "music": "/sounds/muted.mp3",
        "volume": 100,
        "isMuted": true
    },
    "afterSpinSettings": {
        "music2": "/sounds/Crowd Applause 4.mp3",
        "volume2": 100,
        "isMuted2": true,
        "displayMessageAfterSpin": "Congratulations!",
        "autoRemoveCheck": false,
        "confetti": ""
    },
    "appearanceSettings": {
        "basicWheelArrowSelection": "basic-arrow-0.svg",
        "basicWheelPaletteSelect": 0,
        "customPaletteColors": {},
        "premiumWheelSelect": "",
        "threeDWheelSelect": "",
        "appearanceActiveTab": "basicWheel",
        "wheelSize": "small",
        "logoSize": "1x",
        "arrowPosition": "3",
        "selectedRim": "rim.png",
        "selectedLogo": "CenterCircle.png",
        "selectedArrow": "Needle.png",
        "selectedStand": "stand.png",
        "hideWheelStand": false,
        "hideWheelLogo": false,
        "hideWheelRim": false,
        "hideTitle": false,
        "spinDirection": "clockwise",
        "idleSpinEnabled": true,
        "wheelType": "premium",
        "potType":""
    },
    "entriesSettings": {
        "entries": [...participantsName],
        "result": [],
        "maxEntries": 100,
        "entriesToDisplay": 14
    }
}

export const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
};

export const defaultSettingsJSON = {
    entry: {
        entries: "",
        winners: [],
    },
};

export const afterSpinSounds = [
    {
        url: "https://www.potofnames.com/sounds/muted.mp3",
        id: "68d4ea8210808e9f9796a5d3",
    },
    {
        url: "https://www.potofnames.com/sounds/Crowd Applause 4.mp3",
        id: "68d39afcc60ebe78eacfc68d",
    },
    {
        url: "https://www.potofnames.com/sounds/Anticipation 1.mp3",
        id: "68d39cbbc60ebe78eacfc692",
    },
    {
        url: "https://www.potofnames.com/sounds/Crowd Applause 2.mp3",
        id: "68d4e7fa10808e9f9796a5c5",
    },
    {
        url: "https://www.potofnames.com/sounds/Lead Music.mp3",
        id: "68d4e80e10808e9f9796a5c8",
    },
    {
        url: "https://www.potofnames.com/sounds/Loop Sky.mp3",
        id: "68d4e82410808e9f9796a5cb",
    },
    {
        url: "https://www.potofnames.com/sounds/Anticipation 3.mp3",
        id: "68d4e83810808e9f9796a5ce",
    },
];

// export const afterSpinSounds = [
//     "Select Sound",

//     "https://www.potofnames.com/sounds/Crowd Applause 4.mp3",

//     "https://www.potofnames.com/sounds/Anticipation 1.mp3",

//     "https://www.potofnames.com/sounds/Crowd Applause 2.mp3",

//     "https://www.potofnames.com/sounds/Lead Music.mp3",

//     "https://www.potofnames.com/sounds/Anticipation 2.mp3",

//     "https://www.potofnames.com/sounds/Crowd Applause 3.mp3",

//     "https://www.potofnames.com/sounds/Loop Sky.mp3",

//     "https://www.potofnames.com/sounds/Anticipation 3.mp3",

//     "https://www.potofnames.com/sounds/Mambo.mp3",

//     "https://www.potofnames.com/sounds/Anticipation 4.mp3",

//     "https://www.potofnames.com/sounds/Crowd Applause 5.mp3",

//     "https://www.potofnames.com/sounds/Melodic Loop.mp3",

//     "https://www.potofnames.com/sounds/Baglama Melody.mp3",

//     "https://www.potofnames.com/sounds/Drum Loop 1.mp3",

//     "https://www.potofnames.com/sounds/Missile 1.mp3",

//     "https://www.potofnames.com/sounds/Bass Loop Electric.mp3",

//     "https://www.potofnames.com/sounds/Drum Loop 2.mp3",

//     "https://www.potofnames.com/sounds/Missile 2.mp3",

//     "https://www.potofnames.com/sounds/Bass Loop.mp3",

//     "https://www.potofnames.com/sounds/Explosion 1.mp3",

//     "https://www.potofnames.com/sounds/Mystical Sound 1.mp3",

//     "https://www.potofnames.com/sounds/Bell Chime 2.mp3",

//     "https://www.potofnames.com/sounds/Explosion 2.mp3",

//     "https://www.potofnames.com/sounds/Mystical Sound 2.mp3",

//     "https://www.potofnames.com/sounds/Bell Chime.mp3",

//     "https://www.potofnames.com/sounds/Explosion 3.mp3",

//     "https://www.potofnames.com/sounds/Mystical Sound 3.mp3",

//     "https://www.potofnames.com/sounds/Bell Stack Loop.mp3",

//     "https://www.potofnames.com/sounds/Fireworks Blasts &amp; Bursts.mp3",

//     "https://www.potofnames.com/sounds/Mystical Sound 4.mp3",

//     "https://www.potofnames.com/sounds/Bell Stack Synthetic.mp3",

//     "https://www.potofnames.com/sounds/Fireworks.mp3",

//     "https://www.potofnames.com/sounds/Reggae Music.mp3",

//     "https://www.potofnames.com/sounds/Belly Dance 2.mp3",

//     "https://www.potofnames.com/sounds/Genie Sound.mp3",

//     "https://www.potofnames.com/sounds/Riser 2.mp3",

//     "https://www.potofnames.com/sounds/Belly Dance.mp3",

//     "https://www.potofnames.com/sounds/Grooves NYC.mp3",

//     "https://www.potofnames.com/sounds/Riser.mp3",

//     "https://www.potofnames.com/sounds/Bo!.mp3",

//     "https://www.potofnames.com/sounds/Heartbeat 1.mp3",

//     "https://www.potofnames.com/sounds/Rocket.mp3",

//     "https://www.potofnames.com/sounds/Cannon 1.mp3",

//     "https://www.potofnames.com/sounds/Heartbeat 2.mp3",

//     "https://www.potofnames.com/sounds/Shell Drop 1.mp3",

//     "https://www.potofnames.com/sounds/Cannon 2.mp3",

//     "https://www.potofnames.com/sounds/Hip Hop 1.mp3",

//     "https://www.potofnames.com/sounds/Shots Fired 1.mp3",

//     "https://www.potofnames.com/sounds/Chef Bell.mp3",

//     "https://www.potofnames.com/sounds/Hip Hop 2.mp3",

//     "https://www.potofnames.com/sounds/Shots Fired 2.mp3",

//     "https://www.potofnames.com/sounds/Church Bell.mp3",

//     "https://www.potofnames.com/sounds/Horror.mp3",

//     "https://www.potofnames.com/sounds/Shots Fired 3.mp3",

//     "https://www.potofnames.com/sounds/Cowbell Loop.mp3",

//     "https://www.potofnames.com/sounds/Latin House Music.mp3",

//     "https://www.potofnames.com/sounds/Zurna Melody.mp3",

//     "https://www.potofnames.com/sounds/Crowd Applause 1.mp3",

//     "https://www.potofnames.com/sounds/Latin Trumpet.mp3",
// ];

export const duringSpinSounds = [
    {
        url: "https://www.potofnames.com/sounds/muted.mp3",
        id: "68d4ea8210808e9f9796a5d3",
    },
    {
        url: "https://www.potofnames.com/sounds/Crowd Applause 4.mp3",
        id: "68d39afcc60ebe78eacfc68d",
    },
    {
        url: "https://www.potofnames.com/sounds/Anticipation 1.mp3",
        id: "68d39cbbc60ebe78eacfc692",
    },
    {
        url: "https://www.potofnames.com/sounds/Crowd Applause 2.mp3",
        id: "68d4e7fa10808e9f9796a5c5",
    },
    {
        url: "https://www.potofnames.com/sounds/Lead Music.mp3",
        id: "68d4e80e10808e9f9796a5c8",
    },
    {
        url: "https://www.potofnames.com/sounds/Loop Sky.mp3",
        id: "68d4e82410808e9f9796a5cb",
    },
    {
        url: "https://www.potofnames.com/sounds/Anticipation 3.mp3",
        id: "68d4e83810808e9f9796a5ce",
    },
];

// export const duringSpinSounds = [

//     "Select Sound",
//     "https://www.potofnames.com/sounds/Crowd Applause 4.mp3",
//     "https://www.potofnames.com/sounds/Anticipation 1.mp3",
//     "https://www.potofnames.com/sounds/Crowd Applause 2.mp3",
//     "https://www.potofnames.com/sounds/Lead Music.mp3",
//     "https://www.potofnames.com/sounds/Anticipation 2.mp3",
//     "https://www.potofnames.com/sounds/Crowd Applause 3.mp3",
//     "https://www.potofnames.com/sounds/Loop Sky.mp3",
//     "https://www.potofnames.com/sounds/Anticipation 3.mp3",
//     "https://www.potofnames.com/sounds/Mambo.mp3",
//     "https://www.potofnames.com/sounds/Anticipation 4.mp3",
//     "https://www.potofnames.com/sounds/Crowd Applause 5.mp3",
//     "https://www.potofnames.com/sounds/Melodic Loop.mp3",
//     "https://www.potofnames.com/sounds/Baglama Melody.mp3",
//     "https://www.potofnames.com/sounds/Drum Loop 1.mp3",
//     "https://www.potofnames.com/sounds/Missile 1.mp3",
//     "https://www.potofnames.com/sounds/Bass Loop Electric.mp3",
//     "https://www.potofnames.com/sounds/Drum Loop 2.mp3",
//     "https://www.potofnames.com/sounds/Missile 2.mp3",
//     "https://www.potofnames.com/sounds/Bass Loop.mp3",
//     "https://www.potofnames.com/sounds/Explosion 1.mp3",
//     "https://www.potofnames.com/sounds/Mystical Sound 1.mp3",
//     "https://www.potofnames.com/sounds/Bell Chime 2.mp3",
//     "https://www.potofnames.com/sounds/Explosion 2.mp3",
//     "https://www.potofnames.com/sounds/Mystical Sound 2.mp3",
//     "https://www.potofnames.com/sounds/Bell Chime.mp3",
//     "https://www.potofnames.com/sounds/Explosion 3.mp3",
//     "https://www.potofnames.com/sounds/Mystical Sound 3.mp3",
//     "https://www.potofnames.com/sounds/Bell Stack Loop.mp3",
//     "https://www.potofnames.com/sounds/Fireworks Blasts &amp; Bursts.mp3",
//     "https://www.potofnames.com/sounds/Mystical Sound 4.mp3",
//     "https://www.potofnames.com/sounds/Bell Stack Synthetic.mp3",
//     "https://www.potofnames.com/sounds/Fireworks.mp3",
//     "https://www.potofnames.com/sounds/Reggae Music.mp3",
//     "https://www.potofnames.com/sounds/Belly Dance 2.mp3",
//     "https://www.potofnames.com/sounds/Genie Sound.mp3",
//     "https://www.potofnames.com/sounds/Riser 2.mp3",
//     "https://www.potofnames.com/sounds/Belly Dance.mp3",
//     "https://www.potofnames.com/sounds/Grooves NYC.mp3",
//     "https://www.potofnames.com/sounds/Riser.mp3",
//     "https://www.potofnames.com/sounds/Bo!.mp3",
//     "https://www.potofnames.com/sounds/Heartbeat 1.mp3",
//     "https://www.potofnames.com/sounds/Rocket.mp3",
//     "https://www.potofnames.com/sounds/Cannon 1.mp3",
//     "https://www.potofnames.com/sounds/Heartbeat 2.mp3",
//     "https://www.potofnames.com/sounds/Shell Drop 1.mp3",
//     "https://www.potofnames.com/sounds/Cannon 2.mp3",
//     "https://www.potofnames.com/sounds/Hip Hop 1.mp3",
//     "https://www.potofnames.com/sounds/Shots Fired 1.mp3",
//     "https://www.potofnames.com/sounds/Chef Bell.mp3",
//     "https://www.potofnames.com/sounds/Hip Hop 2.mp3",
//     "https://www.potofnames.com/sounds/Shots Fired 2.mp3",
//     "https://www.potofnames.com/sounds/Church Bell.mp3",
//     "https://www.potofnames.com/sounds/Horror.mp3",
//     "https://www.potofnames.com/sounds/Shots Fired 3.mp3",
//     "https://www.potofnames.com/sounds/Cowbell Loop.mp3",
//     "https://www.potofnames.com/sounds/Latin House Music.mp3",
//     "https://www.potofnames.com/sounds/Zurna Melody.mp3",
//     "https://www.potofnames.com/sounds/Crowd Applause 1.mp3",
//     "https://www.potofnames.com/sounds/Latin Trumpet.mp3",

// ]

// export const duringSpinSounds = [
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Crowd Applause 4.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Anticipation 1.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Crowd Applause 2.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Lead Music.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Anticipation 2.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Crowd Applause 3.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Loop Sky.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Anticipation 3.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Mambo.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Anticipation 4.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Crowd Applause 5.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Melodic Loop.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Baglama Melody.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Drum Loop 1.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Missile 1.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Bass Loop Electric.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Drum Loop 2.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Missile 2.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Bass Loop.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Explosion 1.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Mystical Sound 1.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Bell Chime 2.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Explosion 2.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Mystical Sound 2.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Bell Chime.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Explosion 3.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Mystical Sound 3.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Bell Stack Loop.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Fireworks Blasts &amp; Bursts.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Mystical Sound 4.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Bell Stack Synthetic.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Fireworks.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Reggae Music.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Belly Dance 2.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Genie Sound.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Riser 2.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Belly Dance.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Grooves NYC.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Riser.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Bo!.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Heartbeat 1.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Rocket.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Cannon 1.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Heartbeat 2.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Shell Drop 1.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Cannon 2.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Hip Hop 1.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Shots Fired 1.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Chef Bell.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Hip Hop 2.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Shots Fired 2.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Church Bell.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Horror.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Shots Fired 3.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Cowbell Loop.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Latin House Music.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Zurna Melody.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Crowd Applause 1.mp3"
//     },
//     {
//         "title": "Songs",
//         "duration": "8",
//         "url": "https://www.potofnames.com/sounds/Latin Trumpet.mp3"
//     }
// ]

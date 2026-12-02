import { useTranslations } from "next-intl";
import { useMemo, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { premiumWheelList } from "../../common/premiumWheelList";
import { basicWheelPalettes } from "../../common/basicWheelColors";
import { threeDWheelList } from "../../common/threeDWheelList";
import { wheelSizes } from "../../common/data";
import { useEditAllSetting } from "../../context/EditAllSettingContext";
import { getPremiumWheelColors } from "../../common/premiumWheelColors";
import { potList } from "@/app/common/potList";

// Helper function to determine contrast color (white or black) based on background
const getContrastColor = (hexColor: string): string => {
  // Remove # if present
  const hex = hexColor.replace('#', '');

  // Convert to RGB
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  // Calculate luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  // Return black for light colors, white for dark colors
  return luminance > 0.5 ? '#000000' : '#ffffff';
};

export default function AppearanceSetting({
  appearanceSettings: propAppearanceSettings,
  updateAppearanceSettings: propUpdateAppearanceSettings,
}: {
  appearanceSettings?: any;
  updateAppearanceSettings?: any;
} = {}) {
  const tr = useTranslations();
  const context = useEditAllSetting();
  const {
    appearanceSettings: contextAppearanceSettings,
    updateAppearanceSettings: contextUpdateAppearanceSettings,
  } = context;

  // Use props if provided, otherwise use context
  const appearanceSettings = propAppearanceSettings ?? contextAppearanceSettings;
  const updateAppearanceSettings = propUpdateAppearanceSettings ?? contextUpdateAppearanceSettings;

  const [savedPalettes, setSavedPalettes] = useState([]);
  const [localActiveTab, setLocalActiveTab] = useState("basicWheel");

  // Initialize local active tab with current appearance active tab
  useEffect(() => {
    setLocalActiveTab(appearanceSettings.appearanceActiveTab);
  }, [appearanceSettings.appearanceActiveTab]);

  const tabList = useMemo(() => {
    return [
      { id: "basicWheel", label: tr("basicWheel") },
      { id: "premiumWheel", label: tr("premiumWheel") },
      { id: "3D Wheel", label: tr("threeDWheel") },
    ];
  }, [tr]);

  const arrowOptions = [
    { id: "basic-arrow-0", path: "/wheel/arrow/basic-arrow-0.svg" },
    { id: "basic-arrow-1", path: "/wheel/arrow/basic-arrow-1.svg" },
    { id: "basic-arrow-2", path: "/wheel/arrow/basic-arrow-2.svg" },
  ];

  const wheelSizeOptions = [
    { id: "small", label: tr("small") },
    { id: "normal", label: tr("normal") },
    { id: "large", label: tr("large") },
    { id: "extra large", label: tr("extraLarge") },
  ];

  const logoSizeOptions = [
    { id: "1x", label: "1x" },
    { id: "2x", label: "2x" },
    { id: "3x", label: "3x" },
  ];

  const spinDirectionOptions = [
    { id: "clockwise", label: tr("clockwise") },
    { id: "counterclockwise", label: tr("counterclockwise") },
  ];

  const arrowPositionOptions = [
    { id: "3", label: tr("at3OClock") },
    { id: "6", label: tr("at6OClock") },
    { id: "9", label: tr("at9OClock") },
    { id: "12", label: tr("at12OClock") },
  ];

  return (
    <div className="p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
      {/* Navigation Tabs */}
      <div className="px-2 sm:px-4 md:px-6 lg:px-10 mb-4 flex items-center">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide flex-1 justify-between">
          {tabList.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setLocalActiveTab(tab.id);
                updateAppearanceSettings('appearanceActiveTab', tab.id);
                if (tab.id === "basicWheel") {
                  updateAppearanceSettings({ premiumWheelSelect: "", threeDWheelSelect: "" });
                } else if (tab.id === "premiumWheel") {
                  updateAppearanceSettings('threeDWheelSelect', "");
                } else if (tab.id === "3D Wheel") {
                  updateAppearanceSettings('premiumWheelSelect', "");
                }
              }}
              className={`p-2 sm:p-3 px-4 sm:px-6 md:px-8 border-b-2 whitespace-nowrap transition-colors text-sm sm:text-base md:text-lg font-semibold ${localActiveTab === tab.id
                ? "border-black text-black"
                : "border-transparent text-black hover:text-black hover:border-black"
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {localActiveTab === "basicWheel" && (
          <motion.div
            key="basicWheel"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            {/* Wheel Arrows Section */}
            <div>
              <h3 className="text-base sm:text-lg font-semibold mb-3">
                {tr("wheelArrows")}
              </h3>
              <div className="flex gap-3">
                {arrowOptions.map((arrow) => (
                  <button
                    key={arrow.id}
                    onClick={() =>
                      updateAppearanceSettings('basicWheelArrowSelection', arrow.id + ".svg")
                    }
                    className={`w-12 h-12 border-2 rounded-lg flex items-center justify-center transition-colors ${appearanceSettings?.basicWheelArrowSelection === arrow.id + ".svg"
                      ? "border-blue-500"
                      : "border-gray-300 hover:border-blue-500"
                      }`}
                  >
                    <img src={arrow.path} alt={arrow.id} className="w-6 h-6" />
                  </button>
                ))}
              </div>
            </div>

            {/* Basic Wheel Color Palettes */}
            <div>
              <h3 className="text-base sm:text-lg font-semibold mb-3">
                {tr("colorPalettes")}
              </h3>
              <p className="text-gray-500 text-sm mb-4">
                {tr("chooseColorPalette")}
              </p>
              <div className="grid grid-cols-4 gap-3">
                {basicWheelPalettes.map((palette, index) => (
                  <button
                    key={index}
                    onClick={() => updateAppearanceSettings('basicWheelPaletteSelect', index)}
                    className={`w-16 h-16 border-2 rounded-lg flex items-center justify-center transition-colors ${appearanceSettings.basicWheelPaletteSelect === index
                      ? "border-blue-500"
                      : "border-gray-300 hover:border-blue-500"
                      }`}
                  >
                    <div className="flex flex-wrap w-12 h-12 rounded">
                      {palette.slice(0, 4).map((color, colorIndex) => (
                        <div
                          key={`palette-${index}-color-${colorIndex}`}
                          className="w-3 h-3"
                          style={{ backgroundColor: color.fill }}
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Customize Colors Section - Compact & Attractive */}
            {appearanceSettings.basicWheelPaletteSelect !== null && appearanceSettings.basicWheelPaletteSelect !== undefined && (
              <div className="mt-4 p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-base font-semibold text-gray-800">
                    {tr("customizeColors") || "Customize Colors"}
                  </h3>
                  <button
                    onClick={() => {
                      const updatedCustom = { ...appearanceSettings?.customPaletteColors };
                      updatedCustom[appearanceSettings.basicWheelPaletteSelect] = null;
                      updateAppearanceSettings('customPaletteColors', updatedCustom);
                    }}
                    className="text-xs px-3 py-1 bg-white hover:bg-gray-50 text-gray-600 hover:text-gray-800 rounded-md border border-gray-300 transition-colors"
                    title={tr("resetPalette") || "Reset Entire Palette"}
                  >
                    {tr("reset") || "Reset All"}
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {(appearanceSettings?.customPaletteColors?.[appearanceSettings.basicWheelPaletteSelect] || basicWheelPalettes[appearanceSettings.basicWheelPaletteSelect] || []).map((colorItem: { fill: string; color: string }, colorIndex: number) => {
                    const currentPalette = appearanceSettings?.customPaletteColors?.[appearanceSettings.basicWheelPaletteSelect] || basicWheelPalettes[appearanceSettings.basicWheelPaletteSelect];
                    const currentColor = currentPalette[colorIndex];
                    const originalPalette = basicWheelPalettes[appearanceSettings.basicWheelPaletteSelect];
                    const isModified = appearanceSettings?.customPaletteColors?.[appearanceSettings.basicWheelPaletteSelect] &&
                      currentColor.fill !== originalPalette[colorIndex].fill;
                    const inputId = `color-input-${appearanceSettings.basicWheelPaletteSelect}-${colorIndex}`;

                    return (
                      <div
                        key={`basic-color-${appearanceSettings.basicWheelPaletteSelect}-${colorIndex}`}
                        className="relative group bg-white rounded-lg p-2 border border-gray-200 hover:border-blue-400 hover:shadow-md transition-all"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex flex-col items-center gap-2">
                          <div className="relative w-full">
                            <label
                              className="block cursor-pointer"
                              onClick={(e) => e.stopPropagation()}
                              onMouseDown={(e) => e.stopPropagation()}
                            >
                              <input
                                type="color"
                                value={currentColor.fill}
                                onClick={(e) => e.stopPropagation()}
                                onMouseDown={(e) => e.stopPropagation()}
                                onFocus={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                  const updatedPalette = [...(appearanceSettings?.customPaletteColors?.[appearanceSettings.basicWheelPaletteSelect] || basicWheelPalettes[appearanceSettings.basicWheelPaletteSelect])];
                                  updatedPalette[colorIndex] = {
                                    ...updatedPalette[colorIndex],
                                    fill: e.target.value,
                                    color: getContrastColor(e.target.value)
                                  };
                                  updateAppearanceSettings('customPaletteColors', {
                                    ...appearanceSettings?.customPaletteColors,
                                    [appearanceSettings.basicWheelPaletteSelect]: updatedPalette
                                  });
                                }}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                id={inputId}
                              />
                              <div
                                className="w-full h-14 rounded-md border-2 border-gray-300 shadow-sm transition-all cursor-pointer hover:scale-105 hover:border-blue-400 active:scale-95 pointer-events-none"
                                style={{ backgroundColor: currentColor.fill }}
                                title="Click to change color"
                              />
                            </label>
                            {isModified && (
                              <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-sm"></div>
                            )}
                          </div>
                          {isModified && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                const updatedCustom = { ...appearanceSettings?.customPaletteColors };
                                if (updatedCustom[appearanceSettings.basicWheelPaletteSelect]) {
                                  updatedCustom[appearanceSettings.basicWheelPaletteSelect] = [...updatedCustom[appearanceSettings.basicWheelPaletteSelect]];
                                  updatedCustom[appearanceSettings.basicWheelPaletteSelect][colorIndex] = originalPalette[colorIndex];
                                } else {
                                  updatedCustom[appearanceSettings.basicWheelPaletteSelect] = [...originalPalette];
                                }
                                updateAppearanceSettings('customPaletteColors', updatedCustom);
                              }}
                              className="w-full px-2 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition-colors text-xs font-medium flex items-center justify-center gap-1"
                              title={tr("reset") || "Reset this color"}
                            >
                              <span>↺</span>
                              <span>{tr("reset") || "Reset"}</span>
                            </button>
                          )}
                          <span className="text-xs text-gray-500 font-medium">
                            #{colorIndex + 1}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Your Palettes Section */}
            <div>
              <h3 className="text-base sm:text-lg font-semibold mb-3">
                {tr("yourPalettes")}
              </h3>
              <p className="text-gray-500 text-sm">
                {tr("savedPalettesDescription")}
              </p>
            </div>
          </motion.div>
        )}

        {localActiveTab === "premiumWheel" && (
          <motion.div
            key="premiumWheel"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            {/* Premium Wheel Designs Grid */}
            <div>
              <h3 className="text-base sm:text-lg font-semibold mb-4">{tr("designs")}</h3>
              <div className="grid grid-cols-4 gap-4">
                {premiumWheelList.map((wheel) => (
                  <button
                    key={wheel.id}
                    onClick={() => {
                      updateAppearanceSettings('premiumWheelSelect', wheel.id);
                    }}
                    className={`relative w-20 h-20 rounded-full border-2 transition-colors ${appearanceSettings.premiumWheelSelect === wheel.id
                      ? "border-blue-500"
                      : "border-gray-300 hover:border-blue-500"
                      }`}
                  >
                    <img
                      src={wheel.thumbnail}
                      alt={wheel.name}
                      className="w-full h-full rounded-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Rims Section */}
            <div>
              <h3 className="text-base sm:text-lg font-semibold mb-4">{tr("rims")}</h3>
              <div className="flex gap-4">
                <button
                  onClick={() => updateAppearanceSettings('selectedRim', "rim.png")}
                  className={`w-20 h-20 border-2 rounded-lg flex items-center justify-center transition-colors ${appearanceSettings.selectedRim === "rim.png"
                    ? "border-blue-500"
                    : "border-gray-300 hover:border-blue-500"
                    }`}
                >
                  <img
                    src="/wheel/premium/rim.png"
                    alt="Gold Rim"
                    className="w-16 h-16 object-contain"
                  />
                </button>
                <button
                  onClick={() => updateAppearanceSettings('selectedRim', "rim-silver.png")}
                  className={`w-20 h-20 border-2 rounded-lg flex items-center justify-center transition-colors ${appearanceSettings.selectedRim === "rim-silver.png"
                    ? "border-blue-500"
                    : "border-gray-300 hover:border-blue-500"
                    }`}
                >
                  <img
                    src="/wheel/premium/rim-silver.png"
                    alt="Silver Rim"
                    className="w-16 h-16 object-contain"
                  />
                </button>
              </div>
            </div>

            {/* Logos Section */}
            <div>
              <h3 className="text-base sm:text-lg font-semibold mb-4">{tr("logos")}</h3>
              <div className="flex gap-4">
                <button
                  onClick={() => updateAppearanceSettings('selectedLogo', "CenterCircle.png")}
                  className={`w-20 h-20 border-2 rounded-lg flex items-center justify-center transition-colors ${appearanceSettings.selectedLogo === "CenterCircle.png"
                    ? "border-blue-500"
                    : "border-gray-300 hover:border-blue-500"
                    }`}
                >
                  <img
                    src="/wheel/premium/CenterCircle.png"
                    alt="Gold Logo"
                    className="w-16 h-16 object-contain"
                  />
                </button>
                <button
                  onClick={() => updateAppearanceSettings('selectedLogo', "CenterCircleSilver.png")}
                  className={`w-20 h-20 border-2 rounded-lg flex items-center justify-center transition-colors ${appearanceSettings.selectedLogo === "CenterCircleSilver.png"
                    ? "border-blue-500"
                    : "border-gray-300 hover:border-blue-500"
                    }`}
                >
                  <img
                    src="/wheel/premium/CenterCircleSilver.png"
                    alt="Silver Logo"
                    className="w-16 h-16 object-contain"
                  />
                </button>
              </div>
            </div>

            {/* Wheel Arrows Section */}
            <div>
              <h3 className="text-base sm:text-lg font-semibold mb-4">{tr("wheelArrows")}</h3>
              <div className="flex gap-4">
                <button
                  onClick={() => updateAppearanceSettings('selectedArrow', "Needle.png")}
                  className={`w-20 h-20 border-2 rounded-lg flex items-center justify-center transition-colors ${appearanceSettings.selectedArrow === "Needle.png"
                    ? "border-blue-500"
                    : "border-gray-300 hover:border-blue-500"
                    }`}
                >
                  <img
                    src="/wheel/premium/Needle.png"
                    alt="Gold Arrow"
                    className="w-16 h-16 object-contain"
                  />
                </button>
                <button
                  onClick={() => updateAppearanceSettings('selectedArrow', "Needle-silver.png")}
                  className={`w-20 h-20 border-2 rounded-lg flex items-center justify-center transition-colors ${appearanceSettings.selectedArrow === "Needle-silver.png"
                    ? "border-blue-500"
                    : "border-gray-300 hover:border-blue-500"
                    }`}
                >
                  <img
                    src="/wheel/premium/Needle-silver.png"
                    alt="Silver Arrow"
                    className="w-16 h-16 object-contain"
                  />
                </button>
              </div>
            </div>

            {/* Stand Section */}
            <div>
              <h3 className="text-base sm:text-lg font-semibold mb-4">{tr("stand")}</h3>
              <div className="flex gap-4">
                <button
                  onClick={() => updateAppearanceSettings('selectedStand', "stand.png")}
                  className={`w-20 h-20 border-2 rounded-lg flex items-center justify-center transition-colors ${appearanceSettings.selectedStand === "stand.png"
                    ? "border-blue-500"
                    : "border-gray-300 hover:border-blue-500"
                    }`}
                >
                  <img
                    src="/wheel/premium/stand.png"
                    alt="Gold Stand"
                    className="w-16 h-16 object-contain"
                  />
                </button>
                <button
                  onClick={() => updateAppearanceSettings('selectedStand', "stand-silver.png")}
                  className={`w-20 h-20 border-2 rounded-lg flex items-center justify-center transition-colors ${appearanceSettings.selectedStand === "stand-silver.png"
                    ? "border-blue-500"
                    : "border-gray-300 hover:border-blue-500"
                    }`}
                >
                  <img
                    src="/wheel/premium/stand-silver.png"
                    alt="Silver Stand"
                    className="w-16 h-16 object-contain"
                  />
                </button>
              </div>
            </div>

            {/* Customize Premium Wheel Colors Section */}
            {appearanceSettings?.premiumWheelSelect && appearanceSettings?.premiumWheelSelect?.trim() !== '' && (() => {
              const premiumWheelData = getPremiumWheelColors(appearanceSettings.premiumWheelSelect);
              const originalSegments = premiumWheelData.segments || [];

              // Helper to validate and normalize color
              const normalizeColor = (color: any): string => {
                if (!color) return "#000000";
                const colorStr = String(color).trim();
                if (!colorStr || colorStr === '#' || colorStr.length <= 1) return "#000000";
                const hexColor = colorStr.startsWith('#') ? colorStr : `#${colorStr}`;
                // Validate hex format (#RRGGBB or #RGB)
                if (!/^#[0-9A-Fa-f]{3}$|^#[0-9A-Fa-f]{6}$/.test(hexColor)) {
                  return "#000000";
                }
                return hexColor;
              };

              // Normalize segment structure helper
              const normalizeSegment = (seg: any) => ({
                fill: Array.isArray(seg.fill)
                  ? [...seg.fill].map(c => normalizeColor(c))
                  : normalizeColor(seg.fill),
                color: normalizeColor(seg.color)
              });

              // Expand to 6 segments by cycling through original segments - ensure stable structure
              const expandedOriginalSegments = Array.from({ length: 6 }, (_, i) =>
                normalizeSegment(originalSegments[i % originalSegments.length])
              );

              const customSegments = appearanceSettings?.customPaletteColors?.[appearanceSettings.premiumWheelSelect];
              // Ensure custom segments is also expanded to 6 with consistent structure
              let expandedCustomSegments: typeof expandedOriginalSegments;

              if (!customSegments || customSegments.length === 0) {
                expandedCustomSegments = expandedOriginalSegments;
              } else if (customSegments.length >= 6) {
                expandedCustomSegments = customSegments.slice(0, 6).map(normalizeSegment);
              } else {
                expandedCustomSegments = [
                  ...customSegments.map(normalizeSegment),
                  ...Array.from({ length: 6 - customSegments.length }, (_, i) =>
                    expandedOriginalSegments[customSegments.length + i]
                  )
                ];
              }

              return (
                <div className="mt-4 p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border border-gray-200 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-semibold text-gray-800">
                      {tr("customizeColors") || "Customize Colors"}
                    </h3>
                    <button
                      onClick={() => {
                        const updatedCustom = { ...appearanceSettings?.customPaletteColors };
                        updatedCustom[appearanceSettings.premiumWheelSelect] = null;
                        updateAppearanceSettings('customPaletteColors', updatedCustom);
                      }}
                      className="text-xs px-3 py-1 bg-white hover:bg-gray-50 text-gray-600 hover:text-gray-800 rounded-md border border-gray-300 transition-colors"
                      title={tr("resetPalette") || "Reset Entire Palette"}
                    >
                      {tr("reset") || "Reset All"}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {expandedCustomSegments.map((segment: { fill: string | string[]; color: string }, segmentIndex: number) => {
                      const currentSegment = expandedCustomSegments[segmentIndex];
                      const originalSegment = expandedOriginalSegments[segmentIndex];
                      // Check if fill color(s) have been modified
                      const fillIsModified = Array.isArray(currentSegment.fill)
                        ? (Array.isArray(originalSegment.fill)
                          ? (currentSegment.fill[0] !== originalSegment.fill[0] || currentSegment.fill[1] !== originalSegment.fill[1])
                          : currentSegment.fill[0] !== originalSegment.fill)
                        : (Array.isArray(originalSegment.fill)
                          ? currentSegment.fill !== originalSegment.fill[0]
                          : currentSegment.fill !== originalSegment.fill);
                      const isModified = fillIsModified || currentSegment.color !== originalSegment.color;
                      const inputId = `premium-color-input-${appearanceSettings.premiumWheelSelect}-${segmentIndex}`;
                      // Use first color from gradient or single color
                      const fillColor = Array.isArray(currentSegment.fill)
                        ? (currentSegment.fill.length > 0 ? String(currentSegment.fill[0] || "#000000") : "#000000")
                        : String(currentSegment.fill || "#000000");
                      // Check if original was a gradient to preserve gradient structure
                      const isGradient = Array.isArray(originalSegment.fill) && originalSegment.fill.length > 1;

                      return (
                        <div
                          key={`premium-color-${appearanceSettings.premiumWheelSelect}-${segmentIndex}`}
                          className="relative group bg-white rounded-lg p-2 border border-gray-200 hover:border-blue-400 hover:shadow-md transition-all"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex flex-col items-center gap-2">
                            <div className="relative w-full">
                              <label
                                className="block cursor-pointer"
                                onClick={(e) => e.stopPropagation()}
                                onMouseDown={(e) => e.stopPropagation()}
                              >
                                <input
                                  key={`${appearanceSettings.premiumWheelSelect}-${segmentIndex}`}
                                  type="color"
                                  value={fillColor}
                                  onClick={(e) => e.stopPropagation()}
                                  onMouseDown={(e) => e.stopPropagation()}
                                  onFocus={(e) => e.stopPropagation()}
                                  onChange={(e) => {
                                    const existingCustom = appearanceSettings?.customPaletteColors?.[appearanceSettings.premiumWheelSelect];
                                    const baseSegments = existingCustom && existingCustom.length >= 6
                                      ? [...existingCustom]
                                      : [...expandedOriginalSegments];

                                    // Ensure we have 6 segments
                                    while (baseSegments.length < 6) {
                                      baseSegments.push(expandedOriginalSegments[baseSegments.length]);
                                    }

                                    const currentFill = baseSegments[segmentIndex].fill;
                                    const originalFill = expandedOriginalSegments[segmentIndex].fill;

                                    // Normalize and validate the new color value
                                    const newColorValue = normalizeColor(e.target.value || "#000000");

                                    // If original was a gradient, preserve the second color from original (or current if custom)
                                    const newFill = isGradient
                                      ? (() => {
                                        const secondColor = Array.isArray(currentFill) && currentFill[1]
                                          ? normalizeColor(currentFill[1]) // Use current second color if it exists and is custom
                                          : (Array.isArray(originalFill) && originalFill[1]
                                            ? normalizeColor(originalFill[1]) // Fall back to original second color
                                            : newColorValue); // Fall back to new color
                                        return [newColorValue, normalizeColor(secondColor)];
                                      })()
                                      : newColorValue;

                                    baseSegments[segmentIndex] = {
                                      ...baseSegments[segmentIndex],
                                      fill: newFill,
                                      color: getContrastColor(newColorValue)
                                    };

                                    updateAppearanceSettings('customPaletteColors', {
                                      ...appearanceSettings?.customPaletteColors,
                                      [appearanceSettings.premiumWheelSelect]: baseSegments
                                    });
                                  }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                  id={inputId}
                                />
                                <div
                                  className="w-full h-14 rounded-md border-2 border-gray-300 shadow-sm transition-all cursor-pointer hover:scale-105 hover:border-blue-400 active:scale-95 pointer-events-none"
                                  style={{
                                    background: Array.isArray(currentSegment.fill) && currentSegment.fill.length > 1
                                      ? `linear-gradient(135deg, ${currentSegment.fill[0]}, ${currentSegment.fill[1]})`
                                      : (Array.isArray(currentSegment.fill) ? currentSegment.fill[0] : currentSegment.fill)
                                  }}
                                  title="Click to change color"
                                />
                              </label>
                              {isModified && (
                                <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-sm"></div>
                              )}
                            </div>
                            {isModified && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const updatedCustom = { ...appearanceSettings?.customPaletteColors };
                                  const existingCustom = updatedCustom?.[appearanceSettings.premiumWheelSelect];
                                  const baseSegments = existingCustom && existingCustom.length >= 6
                                    ? [...existingCustom]
                                    : [...expandedOriginalSegments];

                                  // Ensure we have 6 segments
                                  while (baseSegments.length < 6) {
                                    baseSegments.push(expandedOriginalSegments[baseSegments.length]);
                                  }

                                  baseSegments[segmentIndex] = expandedOriginalSegments[segmentIndex];
                                  updatedCustom[appearanceSettings.premiumWheelSelect] = baseSegments;
                                  updateAppearanceSettings('customPaletteColors', updatedCustom);
                                }}
                                className="w-full px-2 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition-colors text-xs font-medium flex items-center justify-center gap-1"
                                title={tr("reset") || "Reset this color"}
                              >
                                <span>↺</span>
                                <span>{tr("reset") || "Reset"}</span>
                              </button>
                            )}
                            <span className="text-xs text-gray-500 font-medium">
                              #{segmentIndex + 1}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </motion.div>
        )}

        {localActiveTab === "3D Wheel" && (
          <motion.div
            key="3D Wheel"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            {/* 3D Wheel Designs Grid */}
            <div>
              <h3 className="text-base sm:text-lg font-semibold mb-4">{tr("designs")}</h3>
              <div className="grid grid-cols-3 gap-4">
                {threeDWheelList.map((wheel) => (
                  <button
                    key={wheel.id}
                    onClick={() => {
                      console.log("Selecting 3D wheel:", wheel.id);
                      updateAppearanceSettings('threeDWheelSelect', wheel.id);
                    }}
                    className={`relative w-24 h-24 rounded-lg border-2 transition-colors overflow-hidden ${appearanceSettings.threeDWheelSelect === wheel.id
                      ? "border-blue-500"
                      : "border-gray-300 hover:border-blue-500"
                      }`}
                  >
                    <img
                      src={wheel.thumbnail}
                      alt={wheel.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-70 text-white text-xs p-1 text-center">
                      {wheel.name}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 3D Wheel Info */}
            {appearanceSettings.threeDWheelSelect && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">
                  {
                    threeDWheelList.find((w) => w.id === appearanceSettings.threeDWheelSelect)
                      ?.name
                  }
                </h4>
                <p className="text-gray-500 text-sm">
                  {
                    threeDWheelList.find((w) => w.id === appearanceSettings.threeDWheelSelect)
                      ?.description
                  }
                </p>
                <div className="mt-2 text-xs text-gray-500">
                  {threeDWheelList.find((w) => w.id === appearanceSettings.threeDWheelSelect)
                    ?.hasStand
                    ? tr("includesStand")
                    : tr("noStandIncluded")}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {appearanceSettings?.wheelType === "pot" &&
        <div>
              <h3 className="text-base sm:text-lg font-semibold mb-4">{tr("pot")}</h3>
              <div className="grid grid-cols-4 gap-4">
                {potList.map((pot) => (
                  <button
                    key={pot.id}
                    onClick={() => {
                      updateAppearanceSettings('potType', pot.id);
                    }}
                    className={`relative w-20 h-20 rounded-full border-2 transition-colors ${appearanceSettings.potType === pot.id
                      ? "border-blue-500"
                      : "border-gray-300 hover:border-blue-500"
                      }`}
                  >
                    <img
                      src={pot.thumbnail}
                      alt={pot.name}
                      className="w-full h-full rounded-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>}

        {/* Wheel Size Section */}
        <div>
          <h3 className="text-base sm:text-lg font-semibold mb-3">{tr("wheelSize")}</h3>
          <div className="flex gap-3">
            {wheelSizeOptions.map((size) => (
              <button
                key={size.id}
                onClick={() => updateAppearanceSettings('wheelSize', size.id)}
                className={`px-3 md:px-4 py-1 md:py-2 border-2 text-sm md:text-base rounded-lg transition-colors ${appearanceSettings.wheelSize === size.id
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-gray-300 hover:border-blue-500"
                  }`}
              >
                {size.label}
              </button>
            ))}
          </div>
        </div>

        {/* Logo Size Section */}
        <div>
          <h3 className="text-base sm:text-lg font-semibold mb-3">{tr("logoSize")}</h3>
          <div className="flex gap-3">
            {logoSizeOptions.map((size) => (
              <button
                key={size.id}
                onClick={() => updateAppearanceSettings('logoSize', size.id)}
                className={`px-4 py-2 border-2 rounded-lg transition-colors ${appearanceSettings.logoSize === size.id
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-gray-300 hover:border-blue-500"
                  }`}
              >
                {size.label}
              </button>
            ))}
          </div>
        </div>

        {/* Spin Direction Section */}
        <div>
          <h3 className="text-base sm:text-lg font-semibold mb-3">{tr("spinDirection")}</h3>
          <select
            value={appearanceSettings.spinDirection}
            onChange={(e) => updateAppearanceSettings('spinDirection', e.target.value)}
            className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
          >
            {spinDirectionOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>


        {/* Arrow Position Section */}
        <div>
          <h3 className="text-base sm:text-lg font-semibold mb-3">{tr("arrowPosition")}</h3>
          <select
            value={appearanceSettings.arrowPosition}
            onChange={(e) => updateAppearanceSettings('arrowPosition', e.target.value)}
            className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
          >
            {arrowPositionOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Hide Options Section */}
        <div>
          <h3 className="text-base sm:text-lg font-semibold mb-3">{tr("hideOptions")}</h3>
          <div className="space-y-3">
            {
              localActiveTab !== "basicWheel" &&
              <>
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={appearanceSettings.hideWheelStand}
                    onChange={(e) => updateAppearanceSettings('hideWheelStand', e.target.checked)}
                    className="w-5 h-5 text-blue-600 border-2 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                  />
                  <span className="text-gray-700">{tr("hideWheelStand")}</span>
                </label>

                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={appearanceSettings.hideWheelLogo}
                    onChange={(e) => updateAppearanceSettings('hideWheelLogo', e.target.checked)}
                    className="w-5 h-5 text-blue-600 border-2 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                  />
                  <span className="text-gray-700">{tr("hideWheelLogo")}</span>
                </label>

                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={appearanceSettings.hideWheelRim}
                    onChange={(e) => updateAppearanceSettings('hideWheelRim', e.target.checked)}
                    className="w-5 h-5 text-blue-600 border-2 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                  />
                  <span className="text-gray-700">{tr("hideWheelRim")}</span>
                </label>
              </>
            }

            <label className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={appearanceSettings.hideTitle}
                onChange={(e) => updateAppearanceSettings('hideTitle', e.target.checked)}
                className="w-5 h-5 text-blue-600 border-2 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
              />
              <span className="text-gray-700">{tr("hideTitle")}</span>
            </label>
          </div>
        </div>
      </AnimatePresence>
    </div >
  );
}

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "react-toastify";

export default function ModeOption({
  maxEntries,
  setMaxEntries,
  entriesToDisplay,
  setEntriesToDisplay,
  wheelType,
  setWheelType,
  updateAppearanceSettings
}: any) {
  const t = useTranslations();

  return (
    <div className="w-full p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
      {/* Mode Selector */}
      <div>
        <h3 className="text-base sm:text-lg text-start font-semibold mb-2">
          {t("mode")}
        </h3>
        <div className="flex rounded-lg overflow-hidden border border-[#D14E30]">
          <button
            className={`flex-1 px-3 sm:px-4 py-2 flex items-center justify-center gap-2 transition text-sm sm:text-base ${
              wheelType === "pot" ? "bg-[#D14E30] text-white" : ""
            }`}
            onClick={() => {
              setWheelType("pot");
              updateAppearanceSettings('potType', "pot-1");
              updateAppearanceSettings('wheelType', "pot");
            }}
          >
            {t("pot")}{" "}
            {/* <span className="bg-[#D14E30] px-2 py-0.5 rounded-full text-white">
              {t("comingSoon")}
            </span> */}
          </button>
          <button
            onClick={() => {
              setWheelType("wheel");
              updateAppearanceSettings('potType', "");
              updateAppearanceSettings('wheelType', "wheel");
            }}
            className={`flex-1 px-3 sm:px-4 py-2 transition text-sm sm:text-base ${
              wheelType === "wheel" ? "bg-[#D14E30] text-white" : ""
            }`}
          >
            {t("wheel")}
          </button>
        </div>
      </div>

      {/* Entries */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-base sm:text-lg font-semibold text-start mb-2">
            {t("maximumEntries")}
          </label>
          <div className="flex items-center border border-[#D14E30] rounded-lg overflow-hidden">
            <input
              type="number"
              // disabled={wheelType === "pot"}
              value={
                maxEntries === "" ||
                maxEntries === null ||
                maxEntries === undefined
                  ? ""
                  : maxEntries
              }
              // min={Number(process.env.NEXT_PUBLIC_MIN_ENTRY || 3)}
              // max={Number(process.env.NEXT_PUBLIC_MAX_ENTRY || 100)}
              onChange={(e) => {
                setMaxEntries(e.target.value);
              }}
              // onBlur={(e) => {
              //   const value = e.target.value;
              //   const numValue = Number(value);
              //   const min = Number(process.env.NEXT_PUBLIC_MIN_ENTRY || 3);
              //   const max = Number(process.env.NEXT_PUBLIC_MAX_ENTRY || 100);

              //   if (value === "" || isNaN(numValue)) {
              //     // Allow empty or invalid, but show error
              //     toast.error(t("numberBetween", {
              //       min: min,
              //       max: max,
              //     }));
              //   } else if (numValue < min || numValue > max) {
              //     // Show error for out of range values
              //     toast.error(t("numberBetween", {
              //       min: min,
              //       max: max,
              //     }));
              //   }
              // }}
              className="w-full bg-transparent px-3 py-2 outline-none text-sm sm:text-base"
            />
            {/* <span className="px-3 text-sm text-gray-500">
              /{Number(process.env.NEXT_PUBLIC_MAX_ENTRY || 100)}
            </span> */}
          </div>
        </div>
        <div>
          <label className="text-base sm:text-lg font-semibold text-start mb-2">
            {t("entriesToDisplay")}
          </label>
          <input
            type="number"
            // disabled={wheelType === "pot"}
            min={Number(process.env.NEXT_PUBLIC_MIN_ENTRY_TO_DISPLAY || 3)}
            max={Number(process.env.NEXT_PUBLIC_MAX_ENTRY_TO_DISPLAY || 14)}
            value={
              entriesToDisplay === "" ||
              entriesToDisplay === null ||
              entriesToDisplay === undefined
                ? ""
                : entriesToDisplay
            }
            onChange={(e) => {
              setEntriesToDisplay(e.target.value);
            }}
            className="w-full rounded-lg bg-transparent px-3 py-2 outline-none border border-[#D14E30] text-sm sm:text-base"
          />
        </div>
      </div>
    </div>
  );
}

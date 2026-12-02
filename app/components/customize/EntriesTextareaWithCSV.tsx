// EntriesTextareaWithCSV.jsx
import { useEditAllSetting } from "@/app/context/EditAllSettingContext";
import React, { useRef, useState } from "react";
import { toast } from "react-toastify";

export default function EntriesTextareaWithCSV({
  listOfNames,
  setListOfNames,
}: any) {
  const fileInputRef: any = useRef(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { entriesSettings } = useEditAllSetting();

  // click handler for "Import a CSV (Sample)"
  const onImportClick = () => {
    setError("");
    fileInputRef.current?.click();
  };

  // sample CSV download
  const onDownloadSample = () => {
    const sample = ["Emma", "Henry", "Liam", "Noah", "Olivia", "William"].join(
      "\n"
    );
    const blob = new Blob([sample], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sample-names.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // parse CSV text into names array or throw Error
  const parseCSVText = (text: string) => {
    // normalize newlines and strip BOM
    text = text
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/^\uFEFF/, "");
    const rawLines = text.split("\n").map((l) => l.trim());

    // remove empty lines
    const nonEmpty = rawLines.filter((l) => l.length > 0);
    if (nonEmpty.length === 0) {
      throw new Error("CSV file is empty or has only blank lines.");
    }

    // choose delimiter: prefer semicolon if semicolons and no commas
    const sampleLine = nonEmpty[0];
    const delimiter =
      sampleLine.includes(";") && !sampleLine.includes(",") ? ";" : ",";

    // optional header detection (e.g., first line: "name" or "names")
    let startIndex = 0;
    const firstLower = nonEmpty[0].toLowerCase();
    if (/^name(s)?$/.test(firstLower) || firstLower.includes("name")) {
      startIndex = 1;
    }

    const names = [];
    for (let i = startIndex; i < nonEmpty.length; i++) {
      const row = nonEmpty[i];
      // split by delimiter then trim and remove surrounding quotes
      const cells = row
        .split(delimiter)
        .map((c) => c.trim())
        .map((c) => c.replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1"));

      // If the row has more than one non-empty column, reject because user asked single-column CSV
      const nonEmptyCells = cells.filter((c) => c !== "");
      if (nonEmptyCells.length === 0) continue; // skip fully empty rows
      if (nonEmptyCells.length > 1) {
        throw new Error(
          `CSV must contain only one column of names. Found multiple columns on line ${i + 1
          }.`
        );
      }

      // take first cell as name
      const name = nonEmptyCells[0];
      if (name) names.push(name);
    }

    if (names.length === 0) {
      throw new Error("No valid names found in CSV.");
    }

    return names;
  };

  // file change handler
  const onFileChange = async (e: any) => {
    setError("");
    const file = e.target.files?.[0];
    e.target.value = ""; // clear for next use
    if (!file) return;

    // Optional: limit size to 1MB
    if (file.size > 1 * 1024 * 1024) {
      setError("File is too large. Max 1 MB.");
      return;
    }

    setLoading(true);
    try {
      // modern API
      const text = await file.text();
      const names = parseCSVText(text);

      // update parent state
      setListOfNames(names);
    } catch (err: any) {
      setError(err?.message ?? "Failed to parse CSV.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between mt-4 sm:mt-8 gap-2 mb-2">
        <label className="text-base sm:text-lg font-semibold">
          Entries ({listOfNames.length})
        </label>

        <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
          <button
            type="button"
            onClick={onImportClick}
            className="text-sky-600 font-semibold text-sm sm:text-base md:text-lg hover:underline"
          >
            Import a CSV (Sample)
          </button>

          <button
            type="button"
            onClick={onDownloadSample}
            className="text-xs sm:text-sm text-sky-600 underline cursor-pointer"
            title="Download sample CSV"
          >
            Download sample
          </button>
        </div>
      </div>

      <textarea
        value={listOfNames.join("\n")}
        onChange={(e) => setListOfNames(e.target.value.split("\n"))}
        rows={8}
        className="w-full rounded-lg border border-org p-3 bg-white focus:outline-none focus:ring-2 focus:ring-org text-sm sm:text-base"
      ></textarea>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={onFileChange}
        className="hidden"
      />

      {loading && <p className="mt-2 text-sm text-gray-600">Parsing file...</p>}
      {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
    </div>
  );
}

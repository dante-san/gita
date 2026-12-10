import React from "react";
import { chaptersData, verseCount } from "../constants/gitaData";
import { LANGS } from "../constants/i18n";
import { toNativeDigits } from "../utils/utils";

const selectClass =
  "h-11 w-full min-w-0 rounded-lg border-2 border-amber-500 bg-orange-50 px-2 text-base text-amber-950 shadow-inner " +
  "cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-1";

// Picking a chapter or verse opens it straight away; no search button needed.
const VersePicker = ({ lang, chapter, verse, onPick, className = "" }) => {
  const t = LANGS[lang];
  return (
    <div className={`grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-2 ${className}`}>
      <label className="min-w-0">
        <span className="sr-only">{t.chapter}</span>
        <select value={chapter} onChange={(e) => onPick(Number(e.target.value), 1)} className={selectClass}>
          {chaptersData.chapters.map((ch) => (
            <option key={ch.number} value={ch.number}>
              {t.chapter} {toNativeDigits(ch.number, lang)} · {ch[t.chapterKey]}
            </option>
          ))}
        </select>
      </label>
      <label className="min-w-0">
        <span className="sr-only">{t.verse}</span>
        <select value={verse} onChange={(e) => onPick(chapter, Number(e.target.value))} className={selectClass}>
          {Array.from({ length: verseCount(chapter) }, (_, i) => i + 1).map((v) => (
            <option key={v} value={v}>
              {t.verse} {toNativeDigits(v, lang)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
};

export default VersePicker;

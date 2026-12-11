import React from "react";
import { chaptersData, verseCount } from "../constants/gitaData";
import { LANGS } from "../constants/i18n";
import { toNativeDigits } from "../utils/utils";

// The chapter and the verse sit together in one rounded capsule, with a thin line between them
const selectClass =
  "h-10 w-full min-w-0 appearance-none truncate rounded-full bg-transparent pl-4 pr-8 text-[0.95rem] text-rose-950 " +
  "cursor-pointer transition-colors hover:bg-white/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700";

// A small down arrow, since appearance-none hides the browser's own
const Arrow = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-rose-800">
    <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Picking a chapter or verse opens it straight away; no search button needed.
const VersePicker = ({ lang, chapter, verse, onPick, className = "" }) => {
  const t = LANGS[lang];
  return (
    <div className={`flex h-10 items-center rounded-full border border-amber-700/30 bg-white/80 shadow-sm ${className}`}>
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">{t.chapter}</span>
        <select value={chapter} onChange={(e) => onPick(Number(e.target.value), 1)} className={selectClass}>
          {chaptersData.chapters.map((ch) => (
            <option key={ch.number} value={ch.number}>
              {t.chapter} {toNativeDigits(ch.number, lang)} · {ch[t.chapterKey]}
            </option>
          ))}
        </select>
        <Arrow />
      </label>
      <span aria-hidden="true" className="h-5 w-px shrink-0 bg-amber-700/25" />
      <label className="relative shrink-0">
        <span className="sr-only">{t.verse}</span>
        <select value={verse} onChange={(e) => onPick(chapter, Number(e.target.value))} className={selectClass}>
          {Array.from({ length: verseCount(chapter) }, (_, i) => i + 1).map((v) => (
            <option key={v} value={v}>
              {t.verse} {toNativeDigits(v, lang)}
            </option>
          ))}
        </select>
        <Arrow />
      </label>
    </div>
  );
};

export default VersePicker;

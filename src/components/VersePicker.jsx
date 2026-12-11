import React from "react";
import { chaptersData, verseCount } from "../constants/gitaData";
import { LANGS } from "../constants/i18n";
import { toNativeDigits } from "../utils/utils";

const selectClass =
  "h-11 w-full min-w-0 appearance-none truncate rounded-xl border border-amber-700/35 bg-white/85 pl-3 pr-8 text-base text-rose-950 shadow-sm " +
  "cursor-pointer transition-colors hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700 focus-visible:ring-offset-1";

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
    <div className={`grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] gap-2 ${className}`}>
      <label className="relative min-w-0">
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
      <label className="relative min-w-0">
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

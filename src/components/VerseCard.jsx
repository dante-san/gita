import React, { useEffect, useRef, useState } from "react";
import { LANGS } from "../constants/i18n";
import { verseCount } from "../constants/gitaData";
import { formatVerse, formatVerseNo, toNativeDigits } from "../utils/utils";
import { useVerseAudio } from "../utils/useVerseAudio";
import { ChevronLeft, ChevronRight, Pause, Play, Spinner } from "./Icons";

const navBtn =
  "grid size-11 shrink-0 place-items-center rounded-full bg-rose-700 text-white shadow-md cursor-pointer " +
  "transition-colors hover:bg-rose-800 active:scale-95 motion-reduce:active:scale-100 " +
  "disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-rose-700 " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2";

const formatTime = (seconds, lang) => {
  const s = Math.max(0, Math.floor(seconds));
  return toNativeDigits(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, lang);
};

const STROKE = 3;

// Outline of a pill (or circle when square) that starts and ends at the top centre and runs clockwise.
const pillPath = (w, h) => {
  const s = STROKE / 2;
  const r = h / 2 - s;
  return `M ${w / 2} ${s} H ${w - s - r} A ${r} ${r} 0 0 1 ${w - s - r} ${h - s} H ${s + r} A ${r} ${r} 0 0 1 ${s + r} ${s} Z`;
};

// One button holding the play icon, the label and the time. The recitation's progress is drawn
// on the button's own outline: it starts at the dot on top and fills clockwise back round to it.
const AudioControl = ({ audio, t, lang, compact = false }) => {
  const { status, progress, current, duration, toggle } = audio;
  const label = status === "playing" ? t.pause : status === "error" ? t.audioError : t.play;
  const timeText = `${formatTime(current, lang)} / ${duration ? formatTime(duration, lang) : "–:––"}`;
  const pct = progress * 100;

  const buttonRef = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = buttonRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const d = size.w ? pillPath(size.w, size.h) : "";

  const icon =
    status === "loading" ? (
      <Spinner className="size-4" />
    ) : status === "playing" ? (
      <Pause className="size-4" />
    ) : (
      <Play className="size-4 translate-x-px" />
    );

  return (
    <button
      ref={buttonRef}
      onClick={toggle}
      aria-label={`${label} (${timeText})`}
      className={`relative inline-flex h-12 shrink-0 items-center rounded-full bg-orange-50 text-rose-900 shadow-sm cursor-pointer transition-colors hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2 ${
        compact ? "w-12 justify-center" : "min-w-[10.5rem] gap-2.5 pl-1.5 pr-5"
      }`}
    >
      {d && (
        <svg
          aria-hidden="true"
          width={size.w}
          height={size.h}
          viewBox={`0 0 ${size.w} ${size.h}`}
          className="pointer-events-none absolute inset-0 overflow-visible"
        >
          <path d={d} fill="none" stroke="#d97706" strokeWidth="2" />
          <path
            d={d}
            fill="none"
            stroke="#be123c"
            strokeWidth={STROKE}
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={100 - pct}
            strokeOpacity={pct > 0 ? 1 : 0}
            className="transition-[stroke-dashoffset] duration-300 ease-linear motion-reduce:transition-none"
          />
        </svg>
      )}
      {/* start / end mark */}
      <span aria-hidden="true" className="absolute -top-[1.5px] left-1/2 size-[6px] -translate-x-1/2 rounded-full bg-rose-800" />

      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-rose-700 text-white">
        {icon}
      </span>
      {!compact && (
        <span aria-hidden="true" className="flex flex-col items-start leading-tight">
          <span className="text-sm font-semibold">{label}</span>
          <span className="text-xs tabular-nums text-amber-900">{timeText}</span>
        </span>
      )}
    </button>
  );
};

// App keys this by verse (not language), so the audio keeps going when the language changes.
const VerseCard = ({ lang, entry, loading, onPrevious, onNext }) => {
  const t = LANGS[lang];
  const audio = useVerseAudio(entry.audio_link);
  const total = verseCount(entry.chapter);
  const last = entry.verse_no[entry.verse_no.length - 1];

  return (
    <article
      className={`relative shrink-0 overflow-hidden rounded-xl border-4 border-double border-amber-700 bg-gradient-to-br from-amber-100 via-orange-50 to-rose-100 shadow-xl transition-opacity ${
        loading ? "opacity-70" : ""
      }`}
      aria-busy={loading}
    >
      <div className="verse-mandala"></div>

      <div className="relative flex items-center gap-2 px-2 pt-2 sm:px-3">
        <button onClick={onPrevious ?? undefined} disabled={!onPrevious} className={navBtn} aria-label={t.prev}>
          <ChevronLeft />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <p className="font-crimson text-sm font-semibold text-amber-900 truncate">{entry.chapter_name.replace(/^\d+\.\s*/, "")}</p>
          <h2 className="font-crimson text-base sm:text-lg font-bold text-rose-800">
            {t.chapter} {formatVerseNo(entry.chapter, lang)} · {t.verse} {formatVerseNo(entry.verse_no, lang)}
          </h2>
        </div>
        {/* On short screens the play button moves up here to save space */}
        {entry.audio_link && (
          <span className="hidden short:block">
            <AudioControl audio={audio} t={t} lang={lang} compact />
          </span>
        )}
        <button onClick={onNext ?? undefined} disabled={!onNext} className={navBtn} aria-label={t.next}>
          <ChevronRight />
        </button>
      </div>

      {/* Sanskrit verse: long combined verses scroll inside this box only */}
      <div className="relative purport-scroll max-h-[24dvh] lg:max-h-[30dvh] short:max-h-[20dvh] overflow-y-auto px-4 py-2 short:py-1">
        <p className="font-scripture text-center text-lg sm:text-xl font-semibold leading-relaxed text-rose-900 whitespace-pre-line">
          {formatVerse(entry.verse)}
        </p>
      </div>

      <div className="relative flex items-center justify-center gap-3 px-3 pb-2 short:hidden">
        {entry.audio_link && <AudioControl audio={audio} t={t} lang={lang} />}
      </div>

      {/* How far through the chapter */}
      <div
        className="relative h-1 bg-amber-200"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={last}
        aria-label={`${t.verse} ${last} / ${total}`}
      >
        <div className="h-full bg-gradient-to-r from-amber-600 to-rose-700" style={{ width: `${(last / total) * 100}%` }} />
      </div>
    </article>
  );
};

export default VerseCard;

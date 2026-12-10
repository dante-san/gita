import React, { useEffect, useRef } from "react";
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

// A vertical ripple drawn as a tall strip; sliding it up by half its height loops seamlessly.
const WAVE = "M0 0 H5 Q10 5 5 10 T5 20 T5 30 T5 40 H0 Z";

// The "water" inside the play button. While playing it follows the audio every frame
// (not just the few times a second the audio reports its time), so it glides instead of stepping.
// Only transform is animated, which keeps it smooth on phones too.
const LiquidFill = ({ audioRef, playing, progress }) => {
  const fillRef = useRef(null);
  const restAt = playing ? -1 : progress;

  useEffect(() => {
    const el = fillRef.current;
    if (!el) return;
    const place = (p) => {
      el.style.transform = `translateX(${(p - 1) * 100}%)`;
      el.style.opacity = p > 0 ? "1" : "0";
    };
    const audio = audioRef.current;
    if (restAt >= 0 || !audio) {
      place(Math.max(0, restAt));
      return;
    }
    let id;
    const frame = () => {
      if (audio.duration > 0) place(Math.min(1, audio.currentTime / audio.duration));
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [restAt, audioRef]);

  return (
    <span
      ref={fillRef}
      aria-hidden="true"
      className={`liquid absolute inset-0 -z-10 bg-rose-900 opacity-0 transition-opacity duration-300 will-change-transform ${playing ? "" : "liquid-still"}`}
      style={{ transform: "translateX(-100%)" }}
    >
      {/* surface gloss */}
      <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/15 to-transparent" />
      {/* rippling front edge: a lighter wave behind, the main wave in front */}
      <svg viewBox="0 0 10 40" preserveAspectRatio="none" className="liquid-wave-back absolute -right-[13px] top-0 h-[200%] w-[14px] fill-rose-800">
        <path d={WAVE} />
      </svg>
      <svg viewBox="0 0 10 40" preserveAspectRatio="none" className="liquid-wave absolute -right-[10px] top-0 h-[200%] w-[11px] fill-rose-900">
        <path d={WAVE} />
      </svg>
    </span>
  );
};

// One solid button holding the play icon, the label and the time. As the verse is recited a darker
// "water" fill flows from the left edge (start) to the right edge (end), its front edge rippling.
const AudioControl = ({ audio, t, lang, compact = false }) => {
  const { status, progress, current, duration, toggle, audioRef } = audio;
  const label = status === "playing" ? t.pause : status === "error" ? t.audioError : t.play;
  const timeText = `${formatTime(current, lang)} / ${duration ? formatTime(duration, lang) : "–:––"}`;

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
      onClick={toggle}
      aria-label={`${label} (${timeText})`}
      className={`relative isolate inline-flex h-12 shrink-0 items-center overflow-hidden rounded-full bg-rose-600 text-white shadow-md cursor-pointer transition-colors hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 ${
        compact ? "w-12 justify-center" : "min-w-[10.5rem] gap-2.5 pl-1.5 pr-5"
      }`}
    >
      <LiquidFill audioRef={audioRef} playing={status === "playing"} progress={progress} />

      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-rose-700 shadow-sm">
        {icon}
      </span>
      {!compact && (
        <span aria-hidden="true" className="flex flex-col items-start leading-tight">
          <span className="text-sm font-semibold">{label}</span>
          <span className="text-xs tabular-nums">{timeText}</span>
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

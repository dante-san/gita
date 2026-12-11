import React, { useEffect, useRef } from "react";
import { LANGS } from "../constants/i18n";
import { verseCount } from "../constants/gitaData";
import { formatVerse, formatVerseNo, toNativeDigits } from "../utils/utils";
import { useVerseAudio } from "../utils/useVerseAudio";
import { ChevronLeft, ChevronRight, Pause, Play, PlayAll, Share, Spinner, Bookmark } from "./Icons";
import { toggleSaved, useSaved, verseKey } from "../utils/library";
import toast from "react-hot-toast";

const navBtn =
  "group inline-flex h-11 shrink-0 items-center justify-center gap-1 rounded-full border border-rose-800/25 bg-white/80 px-2.5 text-rose-800 shadow-sm cursor-pointer " +
  "transition-[background-color,transform,box-shadow] duration-200 hover:bg-rose-700 hover:text-white hover:shadow-md active:scale-95 motion-reduce:active:scale-100 " +
  "disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-white/80 disabled:hover:text-rose-800 " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700 focus-visible:ring-offset-2";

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
      <span className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/15 to-transparent" />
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
      className={`relative isolate inline-flex h-12 shrink-0 items-center overflow-hidden rounded-full bg-rose-700 text-white shadow-md shadow-rose-900/25 cursor-pointer transition-[background-color,transform] duration-200 hover:bg-rose-800 active:scale-[0.97] motion-reduce:active:scale-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 ${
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

// Shown while the recitation plays, so the sound can also be seen (helps people who cannot hear it).
const RecitingBadge = ({ t, playing }) => (
  <p
    className={`hidden shrink-0 items-center gap-2 whitespace-nowrap rounded-full sm:inline-flex lg:hidden xl:inline-flex bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900 transition-opacity duration-300 ${
      playing ? "opacity-100" : "opacity-0"
    }`}
    aria-hidden={!playing}
  >
    <span className="sound-bars text-rose-700" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
    {t.reciting}
  </p>
);

// Letters that are actually sung: leave out spaces, danda marks and verse numbers
const weight = (line) => line.replace(/[\s।|॥.0-9୦-୯౦-౯]/g, "").length;

// Which line is being recited right now, guessed from how far the audio has played.
// Each line gets a share of the time that matches its length; the recitation pauses
// between lines, so this keeps step closely enough to follow along.
const lineAt = (lines, progress) => {
  const weights = lines.map(weight);
  const total = weights.reduce((a, b) => a + b, 0);
  if (!total) return -1;
  let acc = 0;
  for (let i = 0; i < lines.length; i++) {
    acc += weights[i];
    if (weights[i] && progress <= acc / total) return i;
  }
  return lines.length - 1;
};

// The verse text, with the line being recited lit up
const VerseText = ({ entry, audio, t }) => {
  const boxRef = useRef(null);
  const lines = formatVerse(entry.verse).split("\n");
  const following = audio.status === "playing" || (audio.status === "loading" && audio.current > 0);
  const now = following ? lineAt(lines, audio.progress) : -1;

  // Keep the lit line in view inside long verses
  useEffect(() => {
    const box = boxRef.current;
    if (!box || now < 0 || box.scrollHeight <= box.clientHeight) return;
    const line = box.querySelector(`[data-line="${now}"]`);
    if (!line) return;
    const top = line.offsetTop - box.clientHeight / 2 + line.offsetHeight / 2;
    box.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [now]);

  return (
    <div ref={boxRef} className="soft-scroll relative max-h-[26dvh] overflow-y-auto px-3 py-2 lg:max-h-[32dvh] short:max-h-[20dvh] short:py-1">
      <p className={`font-scripture t-verse text-center font-semibold text-rose-900 ${following ? "reading" : ""}`} title={following ? t.readAlong : undefined}>
        {lines.map((line, i) =>
          line.trim() ? (
            <React.Fragment key={i}>
              <span data-line={i} className={`verse-line ${i === now ? "is-now" : ""}`}>
                {line}
              </span>
              <br />
            </React.Fragment>
          ) : (
            <span key={i} className="block h-3" aria-hidden="true" />
          ),
        )}
      </p>
    </div>
  );
};

const sideBtn =
  "inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3 text-sm font-semibold cursor-pointer " +
  "transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700 focus-visible:ring-offset-1";

// App keys this by verse (not language), so the audio keeps going when the language changes.
// Save this verse (kept on this phone; listed in the search sheet)
const SaveButton = ({ t, entry }) => {
  const id = verseKey(entry.chapter, entry.verse_no);
  const isSaved = useSaved().includes(id);
  return (
    <button
      onClick={() => {
        toggleSaved(id);
        if (!isSaved) toast.success(t.saved, { id: "saved" });
      }}
      aria-pressed={isSaved}
      aria-label={isSaved ? t.unsave : t.save}
      title={isSaved ? t.unsave : t.save}
      className={`${sideBtn} ${isSaved ? "border-rose-700 bg-rose-50 text-rose-700" : "border-amber-700/30 bg-white/80 text-rose-800"} hover:bg-amber-100`}
    >
      <Bookmark className="size-4" filled={isSaved} />
    </button>
  );
};

const VerseCard = ({
  lang,
  entry,
  loading,
  onPrevious,
  onNext,
  enter = "",
  autoStart = false,
  onAutoStarted,
  onEnded,
  keepPlaying = false,
  onKeepPlaying,
  onShare,
  onShareReady,
  onStartHere,
  compact = false, // phones with the AI tab open: only the chapter and verse line, so the chat has room
}) => {
  const phoneHide = compact ? "max-lg:hidden" : "";
  const t = LANGS[lang];
  const audio = useVerseAudio(entry.audio_link, { autoStart, onAutoStarted, onEnded });
  const total = verseCount(entry.chapter);
  const last = entry.verse_no[entry.verse_no.length - 1];
  const showVerse = t.hasVerseText && entry.verse.length > 0;
  const playing = audio.status === "playing";

  return (
    <article
      className={`card relative shrink-0 overflow-hidden rounded-2xl transition-opacity duration-200 ${enter === "enter-up" ? "" : enter} ${loading ? "opacity-60 delay-150" : ""}`}
      aria-busy={loading}
    >
      <div className="toran" aria-hidden="true" />

      <div className="relative flex items-center gap-2 px-2 pt-1.5 sm:px-3">
        <button onClick={onPrevious ?? undefined} disabled={!onPrevious} className={navBtn} aria-label={t.prev} title={t.prev}>
          <ChevronLeft className="size-5 transition-transform duration-200 group-hover:-translate-x-0.5" />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate font-crimson text-sm font-semibold uppercase tracking-wide text-amber-800">
            {entry.chapter_name.replace(/^\d+\.\s*/, "")}
          </p>
          <h2 className="font-crimson text-lg font-bold text-rose-800 sm:text-xl">
            {t.chapter} {formatVerseNo(entry.chapter, lang)} <span className="text-amber-600">·</span> {t.verse} {formatVerseNo(entry.verse_no, lang)}
          </h2>
          {onStartHere && (
            <button
              onClick={onStartHere}
              className={`${phoneHide} text-sm font-semibold text-rose-700 underline decoration-rose-700/40 underline-offset-2 cursor-pointer hover:text-rose-900`}
            >
              {t.startHere}
            </button>
          )}
        </div>
        {/* On short screens the play button moves up here to save space */}
        {entry.audio_link && (
          <span className={`hidden short:block ${compact ? "max-lg:block" : ""}`}>
            <AudioControl audio={audio} t={t} lang={lang} compact />
          </span>
        )}
        <button onClick={onNext ?? undefined} disabled={!onNext} className={navBtn} aria-label={t.next} title={t.next}>
          <ChevronRight className="size-5 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </div>

      {/* A new verse turns the whole card in; a language change only fades the text */}
      <div key={lang} className={`${enter === "enter-up" ? enter : ""} ${phoneHide}`}>
        {showVerse ? (
          <VerseText entry={entry} audio={audio} t={t} />
        ) : (
          // English: the meaning takes the verse's place
          <div className="soft-scroll relative max-h-[26dvh] overflow-y-auto px-4 py-2 lg:max-h-[32dvh] short:max-h-[20dvh] short:py-1">
            <blockquote className="font-scripture t-lead mx-auto max-w-3xl text-center text-rose-950">
              <span aria-hidden="true" className="font-crimson mr-1 text-3xl leading-none text-amber-500">
                “
              </span>
              {entry.translation}
              <span aria-hidden="true" className="font-crimson ml-1 text-3xl leading-none text-amber-500">
                ”
              </span>
            </blockquote>
          </div>
        )}
      </div>

      {/* Play button in the middle: share to its left, "keep playing" and the "reciting" sign to its right */}
      <div className={`relative flex items-center justify-center gap-2 px-3 pb-2.5 pt-1 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:gap-3 short:hidden ${phoneHide}`}>
        <span className="flex min-w-0 items-center justify-end gap-2 sm:gap-3">
          {entry.audio_link && <RecitingBadge t={t} playing={playing} />}
          <button onClick={onShare} onPointerEnter={onShareReady} onPointerDown={onShareReady} onFocus={onShareReady} aria-label={t.share} title={t.share} className={`${sideBtn} border-amber-700/30 bg-white/80 text-rose-800 hover:bg-amber-100`}>
            <Share className="size-4" />
          </button>
          <SaveButton t={t} entry={entry} />
        </span>
        {entry.audio_link && <AudioControl audio={audio} t={t} lang={lang} />}
        <span className="flex min-w-0 items-center gap-3">
          {entry.audio_link && (
            <button
              onClick={onKeepPlaying}
              aria-pressed={keepPlaying}
              aria-label={t.keepPlaying}
              title={t.keepPlaying}
              className={`${sideBtn} ${keepPlaying ? "border-rose-700 bg-rose-700 text-white hover:bg-rose-800" : "border-amber-700/30 bg-white/80 text-rose-800 hover:bg-amber-100"}`}
            >
              <PlayAll className="size-4" />
              <span className="hidden whitespace-nowrap md:inline lg:hidden xl:inline">{t.keepPlaying}</span>
            </button>
          )}
        </span>
      </div>

      {/* How far through the chapter */}
      <div
        className="relative h-1.5 bg-amber-100"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={last}
        aria-label={`${t.verse} ${last} / ${total}`}
      >
        <div
          className="h-full origin-left transition-transform duration-500 ease-out"
          style={{ transform: `scaleX(${last / total})`, background: "linear-gradient(90deg, var(--accent), #be123c)" }}
        />
      </div>
    </article>
  );
};

export default VerseCard;

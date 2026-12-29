import React, { useCallback, useEffect, useRef, useState } from "react";
import { LANGS } from "../constants/i18n";
import { themeVars } from "../constants/chapterThemes";
import { getVerse, prefetchChapter } from "../utils/api";
import { nextPosition, prevPosition } from "../utils/route";
import { formatVerse, formatVerseNo } from "../utils/utils";
import { loadSanskrit, SHLOKA_FONT } from "../utils/sanskrit";
import { createMusic, savedVolume, unlockAudio } from "../utils/devotionalMusic";
import { useVerseAudio } from "../utils/useVerseAudio";
import { ChevronLeft, ChevronRight, Close, Music, Pause, Play, Repeat, Spinner } from "./Icons";
import "./ReadMode.css";

const MUSIC_KEY = "gita-read-music";
const musicWanted = () => {
  try {
    return localStorage.getItem(MUSIC_KEY) !== "off";
  } catch {
    return true;
  }
};

// Bigger text for short verses, smaller for long ones, always within the screen
const shlokaSize = (n) => (n < 110 ? "clamp(1.45rem, 3.6vw, 2.7rem)" : n < 240 ? "clamp(1.2rem, 2.8vw, 2.05rem)" : "clamp(1rem, 2.1vw, 1.55rem)");
const meaningSize = (n) => (n < 160 ? "clamp(1.15rem, 2.4vw, 1.75rem)" : n < 360 ? "clamp(1.02rem, 1.9vw, 1.4rem)" : "clamp(0.95rem, 1.6vw, 1.2rem)");

// Little specks of light rising through the background (fixed, so they don't jump on re-render)
const SPECKS = Array.from({ length: 22 }, (_, i) => ({
  left: `${(i * 37 + 11) % 100}%`,
  delay: `${-((i * 7.3) % 26)}s`,
  duration: `${18 + ((i * 5) % 14)}s`,
  size: `${2 + (i % 3)}px`,
}));

/**
 * Read mode: the whole screen, one verse at a time – the shloka, then its meaning – over a slowly
 * moving background in the verse's colours, with slow devotional music made in the browser.
 * onClose(position): called with the last verse read, so the page can go there.
 */
const ReadMode = ({ lang, chapter, verse, onClose }) => {
  const t = LANGS[lang];
  const rootRef = useRef(null);
  const [pos, setPos] = useState({ chapter, verse });
  const [slide, setSlide] = useState(null); // { key, entry, shloka }
  const [leaving, setLeaving] = useState(false);
  const [ui, setUi] = useState(true);
  const [musicOn, setMusicOn] = useState(musicWanted);
  const [volume, setVolume] = useState(savedVolume);
  const [autoTurn, setAutoTurn] = useState(false);
  const [recite, setRecite] = useState(false); // keep reciting verse after verse (after a first tap on Listen)
  const musicRef = useRef(null);
  const slideRef = useRef(null);
  useEffect(() => {
    slideRef.current = slide;
  });

  // --- the verse being shown ------------------------------------------------------------------
  useEffect(() => {
    let alive = true;
    const key = `${lang}/${pos.chapter}/${pos.verse}`;
    Promise.all([getVerse(lang, pos.chapter, pos.verse), lang === "english" ? loadSanskrit() : null]).then(([entry, sanskrit]) => {
      if (!alive) return;
      const shloka = lang === "english" ? sanskrit?.[`${entry.chapter}.${entry.verse_no[0]}`] || "" : formatVerse(entry.verse);
      setLeaving(true);
      // let the old verse fade away first (none on the first one)
      setTimeout(
        () => {
          if (!alive) return;
          setSlide({ key, entry, shloka });
          setLeaving(false);
        },
        slideRef.current ? 450 : 0,
      );
      if (entry.chapter < 18) prefetchChapter(lang, entry.chapter + 1);
    });
    return () => {
      alive = false;
    };
  }, [lang, pos]);

  const entry = slide?.entry;
  const next = entry ? nextPosition(entry.chapter, entry.verse_no) : null;
  const prev = entry ? prevPosition(entry.chapter, entry.verse_no) : null;
  const goNext = useCallback(() => next && setPos(next), [next]);
  const goPrev = useCallback(() => prev && setPos(prev), [prev]);

  // --- recitation (the button below has its own player for each verse) ------------------------
  const [audioStatus, setAudioStatus] = useState("idle");
  const onRecitationEnd = () => {
    if (autoTurn && next) setPos(next);
    else setRecite(false);
  };
  const onListen = (stopping) => setRecite(!stopping && autoTurn);
  const audio = { status: audioStatus };

  // --- music ------------------------------------------------------------------------------------
  useEffect(() => {
    if (!musicOn) return;
    const m = createMusic(unlockAudio());
    if (!m) return;
    m.start();
    musicRef.current = m;
    return () => {
      m.stop(1.2);
      musicRef.current = null;
    };
  }, [musicOn]);
  useEffect(() => musicRef.current?.duck(audio.status === "playing"), [audio.status, musicOn]);
  const toggleMusic = () => {
    unlockAudio(); // inside the tap, so phones allow the sound
    setMusicOn((on) => {
      try {
        localStorage.setItem(MUSIC_KEY, on ? "off" : "on");
      } catch {
        // ignore
      }
      return !on;
    });
  };
  const changeVolume = (v) => {
    setVolume(v);
    musicRef.current?.setVolume(v);
  };

  // --- moving on by itself (when not reciting): about the time it takes to read the verse ---------
  useEffect(() => {
    if (!autoTurn || !slide || audio.status === "playing" || audio.status === "loading" || !next) return;
    const words = `${slide.shloka} ${slide.entry.translation}`.split(/\s+/).length;
    const id = setTimeout(goNext, Math.max(22000, words * 550));
    return () => clearTimeout(id);
  }, [autoTurn, slide, audio.status, next, goNext]);

  // --- full screen, screen kept awake, page behind kept still, 3D header paused ------------------
  const close = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    onClose(slideRef.current ? { chapter: slideRef.current.entry.chapter, verse: slideRef.current.entry.verse_no[0] } : null);
  }, [onClose]);

  useEffect(() => {
    const root = rootRef.current;
    root?.requestFullscreen?.().catch(() => {});
    root?.focus({ preventScroll: true });
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.dispatchEvent(new CustomEvent("gita:readmode", { detail: true }));
    let lock = null;
    const keepAwake = () => {
      if (document.visibilityState === "visible")
        navigator.wakeLock
          ?.request("screen")
          .then((l) => (lock = l))
          .catch(() => {});
    };
    keepAwake();
    document.addEventListener("visibilitychange", keepAwake);
    return () => {
      document.body.style.overflow = overflow;
      window.dispatchEvent(new CustomEvent("gita:readmode", { detail: false }));
      document.removeEventListener("visibilitychange", keepAwake);
      lock?.release().catch(() => {});
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    };
  }, []);

  // a long verse scrolls inside the slide: fade its edges so that shows
  const markScroll = useCallback((el) => {
    if (!el) return;
    const check = () => el.toggleAttribute("data-scrolls", el.scrollHeight > el.clientHeight + 4);
    requestAnimationFrame(check);
    setTimeout(check, 1300);
  }, []);

  // --- controls fade away when nobody is using them -----------------------------------------------
  const hideTimer = useRef(0);
  const wake = useCallback(() => {
    setUi(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setUi(false), 3200);
  }, []);
  useEffect(() => {
    hideTimer.current = setTimeout(() => setUi(false), 3200);
    return () => clearTimeout(hideTimer.current);
  }, []);

  // keys: ← → space to move, Esc to close, M for music
  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      // The volume slider uses the arrow keys itself, and Space presses the button that has the focus
      const on = e.target.closest?.("button, input");
      if (on && (e.key === " " || (on.matches("input") && e.key.startsWith("Arrow")))) return wake();
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") goPrev();
      else if (e.key === "Escape") close();
      else if (e.key === "m" || e.key === "M") toggleMusic();
      else return;
      wake();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev, close, wake]);

  // swipe left / right
  const swipe = useRef(null);
  const onPointerDown = (e) => (swipe.current = { x: e.clientX, y: e.clientY });
  const onPointerUp = (e) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.5) (dx < 0 ? goNext : goPrev)();
  };

  const shownChapter = entry ? entry.chapter : chapter; // each chapter has its own colours
  const btn = "inline-flex h-11 min-w-11 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/20 backdrop-blur-md hover:bg-white/20 cursor-pointer transition";

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={t.readMode}
      lang={lang === "odia" ? "or" : lang === "telugu" ? "te" : "en"}
      style={themeVars(shownChapter)}
      data-ui={ui ? "on" : "off"}
      onPointerMove={wake}
      onPointerDown={(e) => {
        wake();
        onPointerDown(e);
      }}
      onPointerUp={onPointerUp}
      className="read-mode fixed inset-0 z-[60] overflow-hidden text-white outline-none select-none"
    >
      <div aria-hidden="true" className="read-bg">
        <div className="read-glow read-glow-1" />
        <div className="read-glow read-glow-2" />
        <div className="read-glow read-glow-3" />
        <div className="read-mandala" />
        <div className="read-specks">
          {SPECKS.map((s, i) => (
            <span key={i} style={{ left: s.left, animationDelay: s.delay, animationDuration: s.duration, width: s.size, height: s.size }} />
          ))}
        </div>
        <div className="read-vignette" />
      </div>

      {/* the verse */}
      <main className="relative z-10 flex h-full items-center justify-center px-12 pt-20 pb-24 sm:px-24 sm:py-24">
        {slide ? (
          <article key={slide.key} ref={markScroll} className={`read-slide soft-scroll max-h-full w-full max-w-4xl overflow-y-auto text-center ${leaving ? "read-out" : "read-in"}`}>
            <p className={`read-kicker text-xs font-semibold sm:text-sm ${lang === "english" ? "uppercase tracking-[0.25em]" : "tracking-wide"}`}>{slide.entry.chapter_name.replace(/^\d+\.\s*/, "")}</p>
            <p className="mt-1 text-sm text-white/70 sm:text-base">
              {t.chapter} {formatVerseNo(slide.entry.chapter, lang)} · {t.verse} {formatVerseNo(slide.entry.verse_no, lang)}
            </p>
            {slide.shloka && (
              <p
                className="read-shloka mt-6 whitespace-pre-line sm:mt-8"
                style={{ fontFamily: SHLOKA_FONT[lang], fontSize: shlokaSize(slide.shloka.length) }}
                lang={lang === "english" ? "sa" : undefined}
              >
                {slide.shloka.replace(/\n\n/g, "\n")}
              </p>
            )}
            <div aria-hidden="true" className="read-ornament my-6 sm:my-8">
              <span />✦<span />
            </div>
            <p className="font-scripture mx-auto max-w-3xl leading-relaxed text-white/95" style={{ fontSize: meaningSize(slide.entry.translation.length) }}>
              {slide.entry.translation}
            </p>
          </article>
        ) : (
          <Spinner className="size-8 text-white/70" />
        )}
      </main>

      {/* previous / next: the sides of the screen */}
      <button onClick={goPrev} disabled={!prev} aria-label={t.prev} className="read-side left-0 justify-start pl-2 sm:pl-5">
        <ChevronLeft className="size-7" />
      </button>
      <button onClick={goNext} disabled={!next} aria-label={t.next} className="read-side right-0 justify-end pr-2 sm:pr-5">
        <ChevronRight className="size-7" />
      </button>

      {/* top: name, close */}
      <div className="read-ui absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 p-3 sm:p-5">
        <p className="font-title truncate text-base font-bold text-white/85 sm:text-lg">{t.title}</p>
        <button onClick={close} aria-label={t.closeReadMode} title={t.closeReadMode} className={btn}>
          <Close className="size-5" />
        </button>
      </div>

      {/* bottom: listen, music, move on by itself */}
      <div className="read-ui absolute inset-x-0 bottom-0 z-20 flex items-center justify-center gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:gap-3 sm:p-5">
        {slide?.entry.audio_link && (
          <ListenButton
            key={slide.key}
            t={t}
            src={slide.entry.audio_link}
            autoStart={recite}
            onEnded={onRecitationEnd}
            onStatus={setAudioStatus}
            onToggle={onListen}
            className={`${btn} gap-2 px-3 sm:px-4`}
          />
        )}
        <div className="flex items-center gap-2 rounded-full bg-white/10 py-1 pr-3 pl-1 ring-1 ring-white/20 backdrop-blur-md">
          <button onClick={toggleMusic} aria-pressed={musicOn} aria-label={musicOn ? t.musicOff : t.musicOn} title={musicOn ? t.musicOff : t.musicOn} className="grid size-9 place-items-center rounded-full hover:bg-white/15 cursor-pointer">
            <Music className="size-5" off={!musicOn} />
          </button>
          <input
            type="range"
            min="0.05"
            max="1"
            step="0.05"
            value={volume}
            disabled={!musicOn}
            onChange={(e) => changeVolume(Number(e.target.value))}
            aria-label={t.volume}
            className="read-volume w-20 sm:w-28"
          />
        </div>
        <button onClick={() => setAutoTurn((a) => !a)} aria-pressed={autoTurn} title={t.autoTurn} aria-label={t.autoTurn} className={`${btn} gap-2 px-3 sm:px-4 ${autoTurn ? "bg-white/30 ring-white/50" : ""}`}>
          <Repeat className="size-5" />
          <span className="hidden text-sm font-semibold sm:inline">{t.autoTurn}</span>
        </button>
      </div>
    </div>
  );
};

// Play / pause the recitation of one verse
const ListenButton = ({ t, src, autoStart, onEnded, onStatus, onToggle, className }) => {
  const audio = useVerseAudio(src, { autoStart, onEnded });
  useEffect(() => onStatus(audio.status), [audio.status, onStatus]);
  useEffect(() => () => onStatus("idle"), [onStatus]);
  const playing = audio.status === "playing";
  return (
    <button
      onClick={() => {
        onToggle(playing || audio.status === "loading");
        audio.toggle();
      }}
      aria-label={playing ? t.pause : t.play}
      title={playing ? t.pause : t.play}
      className={className}
    >
      {audio.status === "loading" ? <Spinner className="size-5" /> : playing ? <Pause className="size-5" /> : <Play className="size-5" />}
      <span className="hidden text-sm font-semibold sm:inline">{playing ? t.pause : t.play}</span>
    </button>
  );
};

export default ReadMode;

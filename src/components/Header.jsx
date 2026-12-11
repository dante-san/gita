import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LANGS } from "../constants/i18n";
import VersePicker from "./VersePicker";
import TempleScene from "./TempleScene";
import { ChevronRight, Search, ReadModeIcon } from "./Icons";
import { unlockAudio } from "../utils/audioContext";
import { useTodaySeen } from "../utils/library";

const FindSheet = lazy(() => import("./FindSheet"));
const ReadMode = lazy(() => import("./ReadMode"));

// If the 3D code can't be loaded (bad connection), fall back to the drawn temple
const LoadFailed = ({ onFail }) => {
  useEffect(() => onFail?.(), [onFail]);
  return null;
};
const Vrindavan = lazy(() => import("./Vrindavan").catch(() => ({ default: LoadFailed })));

// The 3D scene only where it will run smoothly: not when the device asks for less motion or
// to save data, not on phones with little memory, and only where the browser can draw 3D.
const canShow3D = () => {
  if (typeof window === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  if (navigator.connection?.saveData) return false;
  if (/(^|-)2g$/.test(navigator.connection?.effectiveType || "")) return false; // very slow internet: skip the 140 KB
  if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) return false;
  if (navigator.deviceMemory && navigator.deviceMemory < 4) return false;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
};

// Devices that get the 3D scene show only the sky until it is ready, then it fades in;
// the drawn temple is never shown first and swapped out. The 3D code starts loading
// as soon as the page has painted. Others get the drawn temple straight away.
function useHeaderScene() {
  const [mode, setMode] = useState(() => (canShow3D() ? "3d" : "flat"));
  const [load, setLoad] = useState(false);
  useEffect(() => {
    if (mode !== "3d") return;
    const start = () => setLoad(true);
    const id = window.requestIdleCallback ? requestIdleCallback(start, { timeout: 400 }) : setTimeout(start, 100);
    return () => (window.cancelIdleCallback ? cancelIdleCallback(id) : clearTimeout(id));
  }, [mode]);
  return { mode, load: mode === "3d" && load, fallBack: () => setMode("flat") };
}

const pill =
  "min-h-10 rounded-full px-3 text-sm font-semibold cursor-pointer transition-colors duration-200 " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700 focus-visible:ring-offset-1";

const LanguageButtons = ({ lang, onChange }) => (
  <div className="flex shrink-0 rounded-full border border-amber-700/30 bg-white/70 p-1 shadow-sm" role="group" aria-label={LANGS[lang].language}>
    {Object.entries(LANGS).map(([key, l]) => (
      <button
        key={key}
        lang={l.code}
        onClick={() => onChange(key)}
        aria-pressed={lang === key}
        className={`${pill} ${lang === key ? "bg-rose-700 text-white shadow" : "text-rose-900 hover:bg-amber-100"}`}
      >
        {l.label}
      </button>
    ))}
  </div>
);

// One "Aa" button for the language and the text size, opening a small menu
const ViewMenu = ({ lang, onLangChange, textSize }) => {
  const t = LANGS[lang];
  const [at, setAt] = useState(null); // where the menu opens, or null when closed
  const button = useRef(null);
  const menu = useRef(null);
  const close = useCallback((focus) => {
    setAt(null);
    if (focus) button.current?.focus();
  }, []);
  const toggle = () => {
    if (at) return close(false);
    const r = button.current.getBoundingClientRect();
    setAt({ top: r.bottom + 8, right: Math.max(8, window.innerWidth - r.right) });
  };
  useEffect(() => {
    if (!at) return;
    const onKey = (e) => e.key === "Escape" && close(true);
    const onDown = (e) => !menu.current?.contains(e.target) && !button.current?.contains(e.target) && close(false);
    const onResize = () => close(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", onResize);
    };
  }, [at, close]);
  return (
    <>
      <button
        ref={button}
        onClick={toggle}
        aria-expanded={Boolean(at)}
        aria-haspopup="dialog"
        aria-label={`${t.language}, ${t.textSize}`}
        title={`${t.language}, ${t.textSize}`}
        className={`${pill} inline-flex items-center gap-1.5 text-rose-900 hover:bg-amber-100/80 ${at ? "bg-amber-100/80" : ""}`}
      >
        <span aria-hidden="true" className="font-crimson text-lg leading-none">
          A<span className="text-sm">a</span>
        </span>
        <span lang={t.code} className="hidden sm:inline">
          {t.label}
        </span>
        <ChevronRight className={`hidden size-4 transition-transform sm:block ${at ? "-rotate-90" : "rotate-90"}`} />
      </button>
      {at &&
        createPortal(
          <div
            ref={menu}
            role="dialog"
            aria-label={`${t.language}, ${t.textSize}`}
            style={{ top: at.top, right: at.right }}
            className="fixed z-[70] w-max space-y-3 rounded-2xl border border-amber-700/20 bg-white/95 p-3 shadow-xl backdrop-blur"
          >
            <div className="space-y-1.5">
              <p className="px-1 text-xs font-semibold text-amber-900/80">{t.language}</p>
              <LanguageButtons
                lang={lang}
                onChange={(key) => {
                  onLangChange(key);
                  close(true);
                }}
              />
            </div>
            <div className="space-y-1.5">
              <p className="px-1 text-xs font-semibold text-amber-900/80">{t.textSize}</p>
              <TextSizeButtons t={t} textSize={textSize} />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};

const TextSizeButtons = ({ t, textSize }) => (
  <div className="flex w-max shrink-0 rounded-full border border-amber-700/30 bg-white/70 p-1 shadow-sm" role="group" aria-label={t.textSize}>
    <button
      onClick={textSize.smaller}
      disabled={!textSize.canShrink}
      aria-label={t.smaller}
      title={t.smaller}
      className={`${pill} px-2.5 font-crimson text-rose-900 hover:bg-amber-100 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent`}
    >
      A<span aria-hidden="true">−</span>
    </button>
    <button
      onClick={textSize.larger}
      disabled={!textSize.canGrow}
      aria-label={t.larger}
      title={t.larger}
      className={`${pill} px-2.5 font-crimson text-lg text-rose-900 hover:bg-amber-100 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent`}
    >
      A<span aria-hidden="true">+</span>
    </button>
  </div>
);

// Two rows: the scene with the title written on its sky, and below it a toolbar with the chapter and
// verse picker and the buttons, so no button sits on the scene. small: the reader has scrolled the
// verse's text, so the scene shrinks to give the text more room (App works that out).
const Header = ({ lang, onLangChange, chapter, verse, onPick, textSize, small = false }) => {
  const t = LANGS[lang];
  const scene = useHeaderScene();
  const flat = scene.mode === "flat";
  const templeRef = useRef(null);
  const [finding, setFinding] = useState(false);
  const closeFind = useCallback(() => setFinding(false), []);
  const [reading, setReading] = useState(false);
  const openRead = () => {
    unlockAudio(); // inside the tap, so phones allow the music
    setReading(true);
  };
  const closeRead = useCallback(
    (at) => {
      setReading(false);
      if (at && (at.chapter !== chapter || at.verse !== verse)) onPick(at.chapter, at.verse);
    },
    [chapter, verse, onPick],
  );
  return (
    <header className="relative shrink-0">
      <div
        className={`sky relative overflow-hidden ease-out motion-safe:transition-[height] motion-safe:duration-500 short:h-14 ${
          small ? "h-14 sm:h-16 lg:h-[4.5rem]" : "h-[5.5rem] sm:h-[6.5rem] lg:h-[8.5rem]"
        } ${flat ? "" : "is-3d"}`}
      >
        {/* stars, only seen in the cosmic mood */}
        <div aria-hidden="true" className="stars pointer-events-none absolute inset-0" />
        {/* drawn sun and its slowly turning rays (the 3D scene brings its own sun) */}
        {flat && (
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-[-3.5rem] size-64 lg:-top-28 lg:left-[-2rem] lg:size-80">
            <div className="sun-rays absolute inset-0 rounded-full" />
            <div className="sun absolute inset-8 rounded-full" />
          </div>
        )}

        {scene.load && (
          <Suspense fallback={null}>
            <Vrindavan templeRef={templeRef} onFail={scene.fallBack} chapter={chapter} verse={verse} />
          </Suspense>
        )}

        <div className="relative flex h-full items-end gap-2 px-3 lg:px-6">
          {/* The temple's place: the drawn temple, or an empty spot the 3D temple stands in */}
          <span
            ref={templeRef}
            className={`block shrink-0 short:h-11 short:w-10 ${small ? "h-11 w-10 lg:h-16 lg:w-14" : "h-16 w-14 lg:h-24 lg:w-20"}`}
          >
            {flat && <TempleScene className="block size-full overflow-visible" />}
          </span>
        </div>
      </div>

      {/* The toolbar: the title, the chapter and verse picker, and the buttons. On phones and tablets the
          picker takes its own row under the title */}
      <div className="toolbar flex flex-wrap items-center gap-x-2 gap-y-1.5 px-2 py-1.5 sm:px-3 lg:flex-nowrap lg:gap-5 lg:px-6">
        <div className="min-w-0 flex-1 pl-1 lg:flex-none">
          {/* Phones get the short name so it is never cut off */}
          <h1 className="font-title sky-ink truncate text-lg font-bold leading-tight lg:text-[1.4rem]">
            <span className="sm:hidden">{t.shortTitle}</span>
            <span className="hidden sm:inline">{t.title}</span>
          </h1>
          <p className="font-scripture sky-ink-soft truncate text-[0.7rem] leading-tight sm:text-xs short:hidden">
            <span className="font-om" aria-hidden="true">
              ॐ{" "}
            </span>
            {t.shanti.replace(/^\S+\s/, "")}
          </p>
        </div>
        <VersePicker
          lang={lang}
          chapter={chapter}
          verse={verse}
          onPick={onPick}
          className="order-last w-full min-w-0 lg:order-none lg:w-auto lg:max-w-[40rem] lg:flex-1"
        />
        <span className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
          <FindButton t={t} onOpen={() => setFinding(true)} />
          <ReadButton t={t} onOpen={openRead} />
          <ViewMenu lang={lang} onLangChange={onLangChange} textSize={textSize} />
        </span>
      </div>
      {finding && (
        <Suspense fallback={null}>
          <FindSheet lang={lang} chapter={chapter} verse={verse} onClose={closeFind} onGo={onPick} />
        </Suspense>
      )}
      {reading && (
        <Suspense fallback={null}>
          <ReadMode lang={lang} chapter={chapter} verse={verse} onClose={closeRead} />
        </Suspense>
      )}
    </header>
  );
};

// Read mode: the whole screen, verse by verse, with soft music
const ReadButton = ({ t, onOpen }) => (
  <button
    onClick={onOpen}
    aria-label={t.readMode}
    title={t.readMode}
    className={`${pill} grid size-10 place-items-center px-0 text-rose-900 hover:bg-amber-100/80`}
  >
    <ReadModeIcon className="size-5" />
  </button>
);

// Search, saved verses and the verse of the day. A small dot shows until today's verse is opened.
const FindButton = ({ t, onOpen }) => {
  const seen = useTodaySeen();
  return (
    <button
      onClick={onOpen}
      aria-label={seen ? t.findTitle : `${t.findTitle} · ${t.today}`}
      title={t.findTitle}
      className={`${pill} relative grid size-10 place-items-center px-0 text-rose-900 hover:bg-amber-100/80`}
    >
      <Search className="size-5" />
      {!seen && <span aria-hidden="true" className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-rose-600 ring-2 ring-white" />}
    </button>
  );
};

export default Header;

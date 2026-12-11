import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { LANGS } from "../constants/i18n";
import VersePicker from "./VersePicker";
import TempleScene from "./TempleScene";
import { Search, ReadModeIcon } from "./Icons";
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

const LanguageSwitch = ({ lang, onChange }) => {
  const t = LANGS[lang];
  return (
    <>
      {/* Phones: a plain dropdown saves room */}
      <label className="sm:hidden">
        <span className="sr-only">{t.language}</span>
        <select
          value={lang}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 rounded-full border border-amber-700/40 bg-white/80 px-3 text-sm font-semibold text-rose-900 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700"
        >
          {Object.entries(LANGS).map(([key, l]) => (
            <option key={key} value={key}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
      <div
        className="hidden shrink-0 rounded-full border border-amber-700/30 bg-white/70 p-1 shadow-sm sm:flex"
        role="group"
        aria-label={t.language}
      >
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
    </>
  );
};

const TextSize = ({ t, textSize }) => (
  <>
    {/* Phones: one button that steps through the three sizes */}
    <button
      onClick={textSize.canGrow ? textSize.larger : textSize.reset}
      aria-label={`${t.textSize}: ${textSize.level} / 3`}
      title={t.textSize}
      className={`${pill} grid size-10 place-items-center border border-amber-700/30 bg-white/80 px-0 font-crimson text-rose-900 shadow-sm sm:hidden`}
    >
      <span aria-hidden="true">
        A<span className="text-xs">A</span>
      </span>
    </button>
    <TextSizeButtons t={t} textSize={textSize} />
  </>
);

const TextSizeButtons = ({ t, textSize }) => (
  <div className="hidden shrink-0 rounded-full border border-amber-700/30 bg-white/70 p-1 shadow-sm sm:flex" role="group" aria-label={t.textSize}>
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

const Header = ({ lang, onLangChange, chapter, verse, onPick, textSize }) => {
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
    <header className={`sky relative shrink-0 overflow-hidden lg:min-h-[8.5rem] short:min-h-0 ${flat ? "" : "is-3d"}`}>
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
          <Vrindavan templeRef={templeRef} onFail={scene.fallBack} />
        </Suspense>
      )}

      <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2 px-3 pt-2 pb-2.5 lg:min-h-[8.5rem] lg:flex-nowrap lg:px-6 lg:pt-2.5 short:min-h-0">
        <div className="flex min-w-0 flex-1 basis-0 items-end gap-2 lg:flex-none lg:basis-auto lg:mr-auto">
          {/* The temple's place: the drawn temple, or an empty spot the 3D temple stands in */}
          <span ref={templeRef} className="-mb-2.5 block h-16 w-14 shrink-0 lg:h-24 lg:w-20 short:h-11 short:w-10">
            {flat && <TempleScene className="block size-full overflow-visible" />}
          </span>
          <div className="title-plate min-w-0 pb-0.5">
            {/* Phones get the short name so it is never cut off */}
            <h1 className="font-title sky-ink text-lg font-bold leading-tight sm:truncate sm:text-xl lg:text-[1.75rem]">
              <span className="sm:hidden">{t.shortTitle}</span>
              <span className="hidden sm:inline">{t.title}</span>
            </h1>
            <p className="font-scripture sky-ink-soft hidden truncate text-xs leading-tight sm:block sm:text-sm short:hidden">
              <span className="font-om" aria-hidden="true">
                ॐ{" "}
              </span>
              {t.shanti.replace(/^\S+\s/, "")}
            </p>
          </div>
        </div>

        {/* On phones the search button sits at the end of the chapter and verse row */}
        <div className="order-last flex w-full items-center gap-2 lg:order-none lg:w-[28rem] short:order-none short:w-auto short:flex-[2]">
          <VersePicker lang={lang} chapter={chapter} verse={verse} onPick={onPick} className="min-w-0 flex-1" />
          <span className="flex gap-2 sm:hidden">
            <FindButton t={t} onOpen={() => setFinding(true)} />
            <ReadButton t={t} onOpen={openRead} />
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden sm:block">
            <FindButton t={t} onOpen={() => setFinding(true)} />
          </span>
          <span className="hidden sm:block">
            <ReadButton t={t} onOpen={openRead} />
          </span>
          <TextSize t={t} textSize={textSize} />
          <LanguageSwitch lang={lang} onChange={onLangChange} />
        </div>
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
    className={`${pill} grid size-10 place-items-center border border-amber-700/30 bg-white/80 px-0 text-rose-900 shadow-sm hover:bg-amber-100`}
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
      className={`${pill} relative grid size-10 place-items-center border border-amber-700/30 bg-white/80 px-0 text-rose-900 shadow-sm hover:bg-amber-100`}
    >
      <Search className="size-5" />
      {!seen && <span aria-hidden="true" className="absolute top-1.5 right-1.5 size-2.5 rounded-full bg-rose-600 ring-2 ring-white" />}
    </button>
  );
};

export default Header;

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import toast, { Toaster } from "react-hot-toast";
import Header from "./components/Header";
import VerseCard from "./components/VerseCard";
import { TabBar, TabPanel } from "./components/VerseTabs";
import AskAi from "./components/AskAi";
import { Retry, Spinner } from "./components/Icons";
import { LANGS } from "./constants/i18n";
import { TOTAL_CHAPTERS } from "./constants/gitaData";
import { getVerse, prefetchChapter, preloadedVerse } from "./utils/api";
import { moodOf, moodVars } from "./constants/moods";
import { FIRST_VERSE, firstVisit, navigate, nextPosition, parsePath, prevPosition, saveLang, savedPosition, savePosition, subscribeRoute } from "./utils/route";
import { prepareShare, shareVerse } from "./utils/share";
import { useKeepPlaying } from "./utils/useKeepPlaying";
import { usePageTurn } from "./utils/usePageTurn";
import { useTextSize } from "./utils/useTextSize";
import { visibleTab } from "./utils/tabs";
import { homeTitle, showVerseTags } from "./utils/pageTags";

// The page address (/gita/odia/2/47/) says what is shown, so links can be shared and the back button works.
const getPath = () => window.location.pathname;

// Which way the new verse should slide in
const enterFrom = (before, after) => {
  if (!before) return "enter-up";
  const a = before.chapter * 1000 + before.verse_no[0];
  const b = after.chapter * 1000 + after.verse_no[0];
  return b > a ? "enter-next" : b < a ? "enter-prev" : "enter-up";
};

const App = () => {
  const path = useSyncExternalStore(subscribeRoute, getPath);
  const route = parsePath(path);
  const lang = route.lang;
  // No verse in the link: open the last verse read (or 1.1 on a first visit)
  const { chapter, verse } = route.chapter ? route : savedPosition();
  const t = LANGS[lang];
  const textSize = useTextSize();

  const key = `${lang}/${chapter}/${verse}`;
  const [result, setResult] = useState(() => {
    const entry = preloadedVerse(lang, chapter, verse);
    return entry ? { key, entry, error: null, enter: "enter-up" } : { key: null, entry: null, error: null, enter: "" };
  });
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState("translation");
  const shownRef = useRef(null);
  const [keepPlaying, toggleKeepPlaying] = useKeepPlaying();
  // The verse to start playing by itself when it appears ("keep playing")
  const [playFor, setPlayFor] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getVerse(lang, chapter, verse).then(
      (entry) => {
        if (cancelled) return;
        setResult({ key, entry, error: null, enter: enterFrom(shownRef.current, entry) });
        shownRef.current = entry;
        savePosition(chapter, verse);
        // An address without a verse (/gita/ or /gita/odia/) becomes the verse's own address
        if (!route.chapter) navigate({ lang, chapter, verse }, { replace: true });
        // Get the neighbouring chapters ready so crossing into them has no wait
        if (chapter < TOTAL_CHAPTERS) prefetchChapter(lang, chapter + 1);
        if (chapter > 1) prefetchChapter(lang, chapter - 1);
      },
      (error) => {
        if (cancelled) return;
        console.error(error);
        setResult((r) => ({ ...r, key, entry: null, error }));
        toast.error(LANGS[lang].loadError);
      },
    );
    return () => {
      cancelled = true;
    };
    // route.chapter only matters for the first load of an address without a verse
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, lang, chapter, verse, attempt]);

  const loading = result.key !== key;
  const entry = result.entry; // the old verse stays on screen while the next one loads
  const error = !loading ? result.error : null;

  const go = (pos) => navigate({ lang, ...pos });
  const prev = entry ? prevPosition(entry.chapter, entry.verse_no) : null;
  const next = entry ? nextPosition(entry.chapter, entry.verse_no) : null;

  // Turning pages: finger drag on phones; buttons, arrow keys and trackpad swipes everywhere
  const [column, setColumn] = useState(null);
  const page = usePageTurn({ column, onNext: next ? () => go(next) : null, onPrevious: prev ? () => go(prev) : null });

  // Phones: a new verse starts at its top, not halfway down the last one's text
  const shownVerse = entry ? `${lang}-${entry.chapter}-${entry.verse_no[0]}` : "";
  useEffect(() => {
    if (column) column.scrollTop = 0;
  }, [column, shownVerse]);

  // When a verse's recitation ends and "keep playing" is on, go on to the next one and play it
  const onVerseEnded = () => {
    if (!keepPlaying || !next) return;
    setPlayFor(`${next.chapter}.${next.verse}`);
    go(next);
  };
  const autoStart = Boolean(entry && playFor && playFor === `${entry.chapter}.${entry.verse_no[0]}`);

  const onKeepPlaying = () => {
    const on = toggleKeepPlaying();
    toast(on ? t.keepPlayingOn : t.keepPlayingOff, { id: "keep-playing", duration: 2500 });
  };

  // A first-time visitor lands on 2.47; offer the start of the book too
  const showStartHere = firstVisit && chapter === FIRST_VERSE.chapter && verse === FIRST_VERSE.verse;

  const turnRef = useRef(page.turn);
  useEffect(() => {
    turnRef.current = page.turn;
  });

  // Left / right arrow keys move between verses (but not while typing)
  useEffect(() => {
    if (!entry) return;
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (document.querySelector('[aria-modal="true"]')) return; // read mode or search is open on top
      if (e.target.closest?.('input, textarea, select, [contenteditable], [role="tab"]')) return;
      if (e.key === "ArrowLeft") turnRef.current(-1);
      else if (e.key === "ArrowRight") turnRef.current(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [entry]);

  // The page takes on the colours of the verse's mood
  const mood = entry ? moodOf(entry.chapter, entry.verse_no[0]) : null;
  useEffect(() => {
    if (!mood) return;
    const root = document.documentElement;
    for (const [name, value] of Object.entries(moodVars(mood))) root.style.setProperty(name, value);
    root.dataset.mood = mood;
  }, [mood]);

  useEffect(() => {
    document.documentElement.lang = t.code;
  }, [t]);

  // Each verse has its own title and main address. A first visit to an address without a verse
  // (/gita/ or /gita/odia/) keeps that page's own until the reader moves on: search engines see
  // those pages this way, and must not take them for the verse that happens to open.
  const [homeKey] = useState(() => (firstVisit && !route.chapter ? key : null));
  const leftHome = useRef(false);
  useEffect(() => {
    if (!entry || loading) return;
    if (key !== homeKey) leftHome.current = true;
    if (homeKey && !leftHome.current) document.title = homeTitle(lang);
    else showVerseTags(lang, entry);
  }, [entry, loading, key, homeKey, lang]);

  const changeLang = (newLang) => {
    saveLang(newLang);
    navigate({ lang: newLang, chapter, verse });
  };

  const shownTab = tab === "ai" ? "ai" : visibleTab(lang, tab);
  const aiOpen = shownTab === "ai"; // phones only; big screens always show the AI column

  return (
    <>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: "#fff7ed",
            color: "#7c2d12",
            border: "1px solid #f59e0b",
            padding: "12px 16px",
            borderRadius: "14px",
            boxShadow: "0 10px 30px -12px rgba(124,45,18,.35)",
          },
        }}
      />
      <div className="om-watermark" aria-hidden="true">
        ॐ
      </div>

      {/* Exactly one screen tall; only the inner text boxes scroll */}
      <div className="relative z-10 flex h-dvh flex-col overflow-hidden">
        <Header
          lang={lang}
          onLangChange={changeLang}
          chapter={chapter}
          verse={verse}
          onPick={(c, v) => go({ chapter: c, verse: v })}
          textSize={textSize}
        />

        <main className="min-h-0 flex-1 px-2 pt-2 pb-2 sm:px-3 lg:px-6 lg:pt-4 lg:pb-4">
          {!entry ? (
            <div className="grid h-full place-items-center text-center text-amber-900">
              {error ? (
                <div className="space-y-3">
                  <p className="text-lg">{t.loadError}</p>
                  <button
                    onClick={() => setAttempt((n) => n + 1)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-rose-700 px-5 font-semibold text-white cursor-pointer hover:bg-rose-800"
                  >
                    <Retry className="size-4" /> {t.retry}
                  </button>
                </div>
              ) : (
                <p className="inline-flex items-center gap-2 text-lg">
                  <Spinner /> {t.loading}
                </p>
              )}
            </div>
          ) : (
            <div className="mx-auto flex h-full min-h-0 max-w-[96rem] flex-col gap-2 sm:gap-3 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(22rem,2fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-5">
              {/* Reading column */}
              {/* Phones: this whole column scrolls (verse card, then the tabs held at the top, then the
                  full text), so the text gets the whole screen. Big screens: only the text box scrolls. */}
              <div
                ref={setColumn}
                className={`flex min-h-0 touch-pan-y flex-col gap-2 max-lg:overflow-y-auto max-lg:overscroll-contain sm:gap-3 ${aiOpen ? "shrink-0 lg:shrink" : "flex-1"}`}
              >
                <VerseCard
                  key={`${entry.chapter}-${entry.verse_no[0]}`}
                  lang={lang}
                  entry={entry}
                  loading={loading}
                  enter={result.enter}
                  onPrevious={prev ? () => page.turn(-1) : null}
                  onNext={next ? () => page.turn(1) : null}
                  autoStart={autoStart}
                  onAutoStarted={() => setPlayFor(null)}
                  onEnded={onVerseEnded}
                  keepPlaying={keepPlaying}
                  onKeepPlaying={onKeepPlaying}
                  onShare={() => shareVerse(lang, entry)}
                  onShareReady={() => prepareShare(lang, entry)}
                  onStartHere={showStartHere ? () => go({ chapter: 1, verse: 1 }) : null}
                  compact={aiOpen}
                />
                <TabBar lang={lang} tab={shownTab} onTab={setTab} />
                <TabPanel lang={lang} tab={shownTab} entry={entry} className={aiOpen ? "hidden lg:block" : ""} />
              </div>

              {/* AI column: its own tab on phones, always visible on big screens */}
              <AskAi
                key={lang}
                lang={lang}
                entry={entry}
                className={`${aiOpen ? "flex flex-1" : "hidden"} lg:flex`}
              />
            </div>
          )}
        </main>
      </div>
    </>
  );
};

export default App;

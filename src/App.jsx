import React, { useEffect, useState, useSyncExternalStore } from "react";
import toast, { Toaster } from "react-hot-toast";
import Header from "./components/Header";
import VerseCard from "./components/VerseCard";
import { TabBar, TabPanel } from "./components/VerseTabs";
import AskAi from "./components/AskAi";
import { Retry, Spinner } from "./components/Icons";
import { LANGS } from "./constants/i18n";
import { getVerse } from "./utils/api";
import { navigate, nextPosition, parseHash, prevPosition, saveLang, savedPosition, savePosition } from "./utils/route";

// The URL hash (#/odia/2/47) says what is shown, so links can be shared and the back button works.
const subscribeHash = (cb) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const getHash = () => window.location.hash;

const App = () => {
  const hash = useSyncExternalStore(subscribeHash, getHash);
  const route = parseHash(hash);
  const lang = route.lang;
  // No verse in the link: open the last verse read (or 1.1 on a first visit)
  const { chapter, verse } = route.chapter ? route : savedPosition();
  const t = LANGS[lang];

  const key = `${lang}/${chapter}/${verse}`;
  const [result, setResult] = useState({ key: null, entry: null, error: null });
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState("translation");

  useEffect(() => {
    let cancelled = false;
    getVerse(lang, chapter, verse).then(
      (entry) => {
        if (cancelled) return;
        setResult({ key, entry, error: null });
        savePosition(chapter, verse);
      },
      (error) => {
        if (cancelled) return;
        console.error(error);
        setResult({ key, entry: null, error });
        toast.error(LANGS[lang].loadError);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [key, lang, chapter, verse, attempt]);

  const loading = result.key !== key;
  const entry = result.entry; // the old verse stays on screen while the next one loads
  const error = !loading ? result.error : null;

  const go = (pos) => navigate({ lang, ...pos });
  const prev = entry ? prevPosition(entry.chapter, entry.verse_no) : null;
  const next = entry ? nextPosition(entry.chapter, entry.verse_no) : null;

  // Left / right arrow keys move between verses (but not while typing)
  useEffect(() => {
    if (!entry) return;
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
      const pos =
        e.key === "ArrowLeft"
          ? prevPosition(entry.chapter, entry.verse_no)
          : e.key === "ArrowRight"
            ? nextPosition(entry.chapter, entry.verse_no)
            : null;
      if (pos) navigate({ lang, ...pos });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [entry, lang]);

  useEffect(() => {
    document.documentElement.lang = t.code;
    document.title = `${t.title} - Eternal Wisdom Portal`;
  }, [t]);

  const changeLang = (newLang) => {
    saveLang(newLang);
    navigate({ lang: newLang, chapter, verse });
  };

  const aiOpen = tab === "ai"; // phones only; big screens always show the AI column

  return (
    <>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: "#fce9d8",
            color: "#7c2d12",
            border: "2px solid #e07a5f",
            padding: "12px 16px",
            borderRadius: "8px",
          },
        }}
      />
      <div className="om-watermark" aria-hidden="true">
        ॐ
      </div>

      {/* Exactly one screen tall; only the inner text boxes scroll */}
      <div className="relative z-10 flex h-dvh flex-col overflow-hidden">
        <Header lang={lang} onLangChange={changeLang} chapter={chapter} verse={verse} onPick={(c, v) => go({ chapter: c, verse: v })} />

        <main className="min-h-0 flex-1 px-2 pb-2 sm:px-3 lg:px-6 lg:pb-4">
          <div className="kumkum-border relative h-full overflow-hidden rounded-lg bg-gradient-to-br from-orange-50 via-amber-50 to-rose-50 p-2 shadow-2xl sm:p-3">
            <div className="mandala-corner mandala-tl" aria-hidden="true"></div>
            <div className="mandala-corner mandala-tr" aria-hidden="true"></div>
            <div className="mandala-corner mandala-bl" aria-hidden="true"></div>
            <div className="mandala-corner mandala-br" aria-hidden="true"></div>
            <div className="lotus-pattern" aria-hidden="true"></div>

            {!entry ? (
              <div className="relative grid h-full place-items-center text-center text-amber-900">
                {error ? (
                  <div className="space-y-3">
                    <p className="text-lg">{t.loadError}</p>
                    <button
                      onClick={() => setAttempt((n) => n + 1)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-rose-700 px-5 font-semibold text-white cursor-pointer hover:bg-rose-800"
                    >
                      <Retry className="size-4" /> ↻
                    </button>
                  </div>
                ) : (
                  <p className="inline-flex items-center gap-2 text-lg">
                    <Spinner /> {t.loading}
                  </p>
                )}
              </div>
            ) : (
              <div className="relative flex h-full min-h-0 flex-col gap-2 sm:gap-3 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(20rem,2fr)] lg:grid-rows-[minmax(0,1fr)]">
                {/* Reading column */}
                <div className={`flex min-h-0 flex-col gap-2 sm:gap-3 ${aiOpen ? "shrink-0 lg:shrink" : "flex-1"}`}>
                  <VerseCard key={`${entry.chapter}-${entry.verse_no[0]}`} lang={lang} entry={entry} loading={loading} onPrevious={prev ? () => go(prev) : null} onNext={next ? () => go(next) : null} />
                  <TabBar lang={lang} tab={tab} onTab={setTab} />
                  <TabPanel tab={tab} entry={entry} className={aiOpen ? "hidden lg:block" : ""} />
                </div>

                {/* AI column: its own tab on phones, always visible on big screens */}
                <AskAi
                  key={`${lang}/${entry.chapter}/${entry.verse_no[0]}`}
                  lang={lang}
                  entry={entry}
                  className={`${aiOpen ? "flex flex-1" : "hidden"} lg:flex`}
                />
              </div>
            )}
          </div>
        </main>
      </div>
    </>
  );
};

export default App;

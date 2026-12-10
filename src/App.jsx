import React, { useEffect, useState, useSyncExternalStore } from "react";
import toast, { Toaster } from "react-hot-toast";
import Header from "./components/Header";
import SearchBox from "./components/SearchBox";
import DisplayBox from "./components/DisplayBox";
import AskAi from "./components/AskAi";
import Footer from "./components/Footer";
import { LANGS } from "./constants/i18n";
import { getVerse } from "./utils/api";
import { navigate, nextPosition, parseHash, prevPosition, saveLang } from "./utils/route";

// The URL hash (#/odia/2/47) is the single source of truth for what is shown,
// so links can be shared and the back button works.
const subscribeHash = (cb) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const getHash = () => window.location.hash;

const App = () => {
  const hash = useSyncExternalStore(subscribeHash, getHash);
  const { lang, chapter, verse } = parseHash(hash);
  const t = LANGS[lang];

  const key = chapter ? `${lang}/${chapter}/${verse}` : null;
  const [result, setResult] = useState({ key: null, entry: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    getVerse(lang, chapter, verse).then(
      (entry) => !cancelled && setResult({ key, entry, error: null }),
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

  const loading = Boolean(key) && result.key !== key;
  const entry = key ? result.entry : null; // keeps the old verse on screen while the next one loads
  const error = key && result.key === key ? result.error : null;

  const prev = entry ? prevPosition(entry.chapter, entry.verse_no) : null;
  const next = entry ? nextPosition(entry.chapter, entry.verse_no) : null;
  const goPrev = prev ? () => navigate({ lang, ...prev }) : null;
  const goNext = next ? () => navigate({ lang, ...next }) : null;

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

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          className: "font-crimson text-orange-900",
          style: {
            background: "#fce9d8",
            border: "2px solid #e07a5f",
            padding: "12px 16px",
            borderRadius: "8px",
          },
        }}
      />

      {/* OM Watermark */}
      <div className="om-watermark">ॐ</div>

      {/* Main Container: page scrolls on phones, fixed height on bigger screens */}
      <div className="min-h-screen md:h-screen flex flex-col md:overflow-hidden px-3 md:px-6 pt-4 pb-1 relative z-10">
        <Header lang={lang} onLangChange={changeLang} />

        {/* Main Content Container with Kumkum Border */}
        <div className="kumkum-border bg-gradient-to-br from-orange-50 via-amber-50 to-rose-50 p-3 rounded-lg shadow-2xl relative overflow-hidden flex-1 flex flex-col md:min-h-0">
          <div className="mandala-corner mandala-tl"></div>
          <div className="mandala-corner mandala-tr"></div>
          <div className="mandala-corner mandala-bl"></div>
          <div className="mandala-corner mandala-br"></div>
          <div className="lotus-pattern"></div>

          <div className="flex-1 md:overflow-hidden md:min-h-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:h-full">
              {/* Left Column: Search & Verse */}
              <div className="flex flex-col gap-3 md:h-full md:min-h-0">
                <SearchBox
                  key={key ?? "none"}
                  lang={lang}
                  chapter={chapter}
                  verse={verse}
                  onSearch={(ch, v) => navigate({ lang, chapter: ch, verse: v })}
                />
                <DisplayBox
                  lang={lang}
                  entry={entry}
                  loading={loading}
                  error={error}
                  onRetry={() => setAttempt((n) => n + 1)}
                  onPrevious={goPrev}
                  onNext={goNext}
                />
              </div>

              {/* Right Column: Ask AI */}
              <div className="relative z-10 md:h-full md:min-h-0">
                <AskAi key={entry ? `${lang}/${entry.chapter}/${entry.verse_no[0]}` : "none"} lang={lang} entry={entry} />
              </div>
            </div>
          </div>
        </div>

        <Footer />
      </div>
    </>
  );
};

export default App;

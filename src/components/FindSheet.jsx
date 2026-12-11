import React, { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { LANGS } from "../constants/i18n";
import { SITE_ORIGIN } from "../constants/site";
import { buildPath } from "../utils/route";
import { formatVerseNo } from "../utils/utils";
import { escape, loadIndex, searchVerses, verseOfTheDay } from "../utils/searchIndex";
import { canvasToFile, drawTodayCard } from "../utils/todayCard";
import { markTodaySeen, toggleSaved, useSaved, verseKey } from "../utils/library";
import { install, keepWholeGita, keptLangs, offlineSupported, useCanInstall } from "../utils/offline";
import { Bookmark, Close, Download, Search, Share, Spinner } from "./Icons";

// One sheet for finding verses: search, the verse of the day (with a picture to share),
// saved verses, and keeping the Gita on the phone for reading without internet.
const FindSheet = ({ lang, onClose, onGo }) => {
  const t = LANGS[lang];
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);
  const saved = useSaved();

  useEffect(() => {
    let alive = true;
    loadIndex(lang)
      .then((r) => alive && setRows(r))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [lang]);

  // Escape closes; the page behind does not scroll
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    inputRef.current?.focus({ preventScroll: true });
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const results = useMemo(() => (rows && query.trim().length >= 2 ? searchVerses(rows, query) : null), [rows, query]);
  const go = (row) => {
    onGo(row.chapter, row.verseNo[0]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-rose-950/40 backdrop-blur-sm sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.findTitle}
        onClick={(e) => e.stopPropagation()}
        className="sheet-in flex h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-[#fffaf1] shadow-2xl sm:h-[86dvh] sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-amber-700/15 p-3">
          <label className="flex min-h-11 flex-1 items-center gap-2 rounded-full border border-amber-700/30 bg-white px-4 focus-within:border-rose-600 focus-within:ring-2 focus-within:ring-rose-600/20">
            <Search className="size-5 shrink-0 text-amber-700" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.find}
              className="font-chat min-w-0 flex-1 bg-transparent py-2 text-base text-rose-950 outline-none placeholder:text-amber-900/50"
            />
          </label>
          <button onClick={onClose} aria-label={t.close} title={t.close} className="grid size-11 shrink-0 place-items-center rounded-full text-rose-900 hover:bg-amber-100 cursor-pointer">
            <Close className="size-5" />
          </button>
        </div>

        <div className="soft-scroll min-h-0 flex-1 overflow-y-auto px-3 py-3 sm:px-4">
          {results ? (
            <Results t={t} lang={lang} results={results} query={query} onPick={go} />
          ) : (
            <div className="space-y-5">
              {rows ? <Today t={t} lang={lang} rows={rows} onRead={go} /> : !failed && <Waiting t={t} />}
              <Saved t={t} lang={lang} rows={rows} saved={saved} onPick={go} />
              <Offline t={t} lang={lang} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Waiting = ({ t }) => (
  <p className="flex items-center justify-center gap-2 py-6 text-amber-900">
    <Spinner /> {t.searchLoading}
  </p>
);

const ref = (t, lang, row) => `${t.chapter} ${formatVerseNo(row.chapter, lang)} · ${t.verse} ${formatVerseNo(row.verseNo, lang)}`;

// Light up the words that were searched for
const Highlight = ({ text, query }) => {
  const words = query
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .map(escape);
  if (!words.length) return text;
  const parts = text.split(new RegExp(`(${words.join("|")})`, "giu"));
  return parts.map((p, i) => (i % 2 ? <mark key={i} className="rounded bg-amber-200/80 px-0.5 text-rose-950">{p}</mark> : p));
};

const Results = ({ t, lang, results, query, onPick }) =>
  results.length ? (
    <>
      <p className="mb-2 px-1 text-sm text-amber-900">{t.results.replace("{n}", formatVerseNo(results.length, lang))}</p>
      <ul className="space-y-2">
        {results.map((row) => (
          <li key={verseKey(row.chapter, row.verseNo)}>
            <button onClick={() => onPick(row)} className="w-full rounded-2xl border border-amber-700/20 bg-white p-3 text-left hover:border-rose-600/40 hover:bg-amber-50 cursor-pointer">
              <span className="font-crimson text-sm font-bold text-rose-800">{ref(t, lang, row)}</span>
              <span className="font-scripture mt-0.5 line-clamp-3 block text-[0.95rem] leading-relaxed text-rose-950">
                <Highlight text={row.meaning} query={query} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  ) : (
    <p className="py-10 text-center text-amber-900">{t.noResults}</p>
  );

// Today's verse with its picture
const Today = ({ t, lang, rows, onRead }) => {
  const row = useMemo(() => verseOfTheDay(rows), [rows]);
  const [canvas, setCanvas] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    markTodaySeen();
    let alive = true;
    drawTodayCard({
      lang,
      row,
      labels: { today: t.today, title: t.title, chapter: t.chapter, verse: t.verse },
      verseNoText: { chapter: formatVerseNo(row.chapter, lang), verse: formatVerseNo(row.verseNo, lang) },
      site: `${SITE_ORIGIN.replace(/^https?:\/\//, "")}${buildPath({ lang, chapter: row.chapter, verse: row.verseNo[0] })}`,
    }).then((c) => alive && setCanvas(c));
    return () => {
      alive = false;
    };
  }, [lang, row, t]);

  const url = useMemo(() => canvas?.toDataURL("image/jpeg", 0.85), [canvas]);

  const share = async () => {
    if (!canvas || busy) return;
    setBusy(true);
    try {
      const name = `gita-${row.chapter}-${row.verseNo[0]}.png`;
      const file = await canvasToFile(canvas, name);
      const link = SITE_ORIGIN + buildPath({ lang, chapter: row.chapter, verse: row.verseNo[0] });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `${t.today} · ${t.title} ${ref(t, lang, row)}\n${link}` });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        toast.success(t.pictureSaved);
      }
    } catch {
      // closed the share sheet: nothing to do
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label={t.today} className="today-card overflow-hidden rounded-3xl p-3 text-white shadow-lg sm:p-4">
      <div className="flex gap-3 sm:gap-4">
        <button onClick={() => onRead(row)} className="w-32 shrink-0 self-start cursor-pointer overflow-hidden rounded-2xl shadow-md ring-1 ring-white/30 sm:w-44" aria-label={t.readIt}>
          {url ? <img src={url} alt="" className="block aspect-[4/5] w-full object-cover" /> : <span className="block aspect-[4/5] w-full animate-pulse bg-white/15" />}
        </button>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-200">{t.today}</p>
          <p className="font-crimson text-base font-bold">{ref(t, lang, row)}</p>
          <p className="font-scripture mt-1 line-clamp-4 text-sm leading-relaxed text-white/90 sm:line-clamp-6 sm:text-[0.95rem]">{row.meaning}</p>
          <div className="mt-auto flex flex-wrap gap-2 pt-3">
            <button onClick={() => onRead(row)} className="min-h-10 rounded-full bg-white px-4 text-sm font-semibold text-rose-800 shadow hover:bg-amber-50 cursor-pointer">
              {t.readIt}
            </button>
            <button onClick={share} disabled={!canvas || busy} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/50 bg-white/10 px-4 text-sm font-semibold hover:bg-white/20 disabled:opacity-60 cursor-pointer">
              {busy ? <Spinner className="size-4" /> : <Share className="size-4" />} {t.sharePicture}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

const Saved = ({ t, lang, rows, saved, onPick }) => {
  const list = saved
    .map((id) => {
      const [c, v] = id.split(".").map(Number);
      return { id, row: rows?.find((r) => r.chapter === c && r.verseNo.includes(v)) ?? { chapter: c, verseNo: [v], meaning: "" } };
    })
    .filter(Boolean);
  return (
    <section>
      <h3 className="mb-2 flex items-center gap-2 px-1 font-bold text-rose-900">
        <Bookmark className="size-4 text-amber-700" /> {t.savedTitle}
      </h3>
      {list.length ? (
        <ul className="space-y-2">
          {list.map(({ id, row }) => (
            <li key={id} className="flex items-stretch gap-1 rounded-2xl border border-amber-700/20 bg-white">
              <button onClick={() => onPick(row)} className="min-w-0 flex-1 p-3 text-left cursor-pointer">
                <span className="font-crimson text-sm font-bold text-rose-800">{ref(t, lang, row)}</span>
                {row.meaning && <span className="font-scripture mt-0.5 line-clamp-2 block text-[0.95rem] text-rose-950">{row.meaning}</span>}
              </button>
              <button onClick={() => toggleSaved(id)} aria-label={t.unsave} title={t.unsave} className="grid w-12 shrink-0 place-items-center rounded-r-2xl text-rose-700 hover:bg-amber-50 cursor-pointer">
                <Close className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-amber-700/30 p-4 text-center text-sm text-amber-900">{t.savedEmpty}</p>
      )}
    </section>
  );
};

const Offline = ({ t, lang }) => {
  const canInstall = useCanInstall();
  const [state, setState] = useState(() => (keptLangs().includes(lang) ? "done" : "idle"));
  const [progress, setProgress] = useState(0);
  if (!offlineSupported() && !canInstall) return null;
  const keep = async () => {
    setState("busy");
    try {
      await keepWholeGita(lang, setProgress);
      setState("done");
    } catch {
      setState("idle");
      toast.error(t.offlineFailed);
    }
  };
  return (
    <section className="flex flex-wrap gap-2">
      {offlineSupported() &&
        (state === "done" ? (
          <p className="flex min-h-11 items-center gap-2 rounded-full bg-emerald-50 px-4 text-sm font-semibold text-emerald-800">✓ {t.keptOffline}</p>
        ) : (
          <button onClick={keep} disabled={state === "busy"} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-amber-700/30 bg-white px-4 text-sm font-semibold text-rose-900 hover:bg-amber-50 disabled:opacity-70 cursor-pointer">
            {state === "busy" ? <Spinner className="size-4" /> : <Download className="size-4" />}
            {state === "busy" ? `${t.keepingOffline} ${Math.round(progress * 100)}%` : t.keepOffline}
          </button>
        ))}
      {canInstall && (
        <button onClick={install} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800 cursor-pointer">
          {t.installApp}
        </button>
      )}
    </section>
  );
};

export default FindSheet;

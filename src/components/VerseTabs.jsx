import React, { useLayoutEffect, useRef, useState } from "react";
import { LANGS } from "../constants/i18n";
import { tabIdsFor } from "../utils/tabs";
import { BookOpen, Lamp, ListWords, Sparkles } from "./Icons";

const TABS = {
  translation: { icon: BookOpen, label: (t) => t.translation },
  synonyms: { icon: ListWords, label: (t) => t.synonyms },
  purport: { icon: Lamp, label: (t) => t.purport },
  ai: { icon: Sparkles, label: (t) => t.tabAi, mobileOnly: true },
};

const tabsFor = (lang) => tabIdsFor(lang).map((id) => ({ id, ...TABS[id] }));

// "word-meaning; word-meaning; ..." -> [{ word, meaning }]
const parseWords = (text) =>
  text
    .split(";")
    .map((part) => part.trim().replace(/[।.]\s*$/, ""))
    .filter(Boolean)
    .map((part) => {
      const i = part.indexOf("—") >= 0 ? part.indexOf("—") : part.indexOf("-");
      return i > 0 ? { word: part.slice(0, i).trim(), meaning: part.slice(i + 1).trim() } : { word: "", meaning: part };
    });

export const TabBar = ({ lang, tab, onTab }) => {
  const t = LANGS[lang];
  const listRef = useRef(null);
  const [pill, setPill] = useState(null); // where the sliding highlight sits

  // Move the highlight under the chosen tab (and again when the bar changes size)
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const place = () => {
      const el = list.querySelector(`[data-tab="${tab}"]`);
      setPill(el && el.offsetParent ? { x: el.offsetLeft, w: el.offsetWidth, h: el.offsetHeight, y: el.offsetTop } : null);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(list);
    return () => ro.disconnect();
  }, [tab, lang]);

  // ARIA tabs pattern: arrow keys / Home / End move between the visible tabs
  const onKeyDown = (e) => {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(e.key)) return;
    const tabs = [...listRef.current.querySelectorAll('[role="tab"]')].filter((el) => el.offsetParent);
    const i = tabs.indexOf(document.activeElement);
    const nextIndex =
      e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    e.preventDefault();
    tabs[nextIndex].focus();
    onTab(tabs[nextIndex].dataset.tab);
  };

  return (
    <div
      ref={listRef}
      onKeyDown={onKeyDown}
      role="tablist"
      aria-label="Verse sections"
      className="sticky top-0 z-20 flex shrink-0 gap-1 rounded-2xl border lg:hidden border-amber-700/25 bg-amber-100/95 p-1 shadow-md shadow-amber-900/10 backdrop-blur-sm sm:rounded-full"
    >
      {pill && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-0 rounded-xl bg-rose-700 shadow-md shadow-rose-900/20 transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:rounded-full"
          style={{ transform: `translate(${pill.x}px, ${pill.y}px)`, width: pill.w, height: pill.h }}
        />
      )}
      {tabsFor(lang).map(({ id, icon, label, mobileOnly }) => {
        const Icon = icon;
        const selected = tab === id;
        return (
          <button
            key={id}
            role="tab"
            id={`tab-${id}`}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            data-tab={id}
            aria-controls={id === "ai" ? "ai-panel" : "tab-panel"}
            onClick={() => onTab(id)}
            className={`${mobileOnly ? "lg:hidden" : ""} relative z-10 flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-xs font-semibold leading-tight cursor-pointer transition-colors duration-300 sm:flex-row sm:gap-1.5 sm:rounded-full sm:px-2 sm:text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700 focus-visible:ring-offset-1 ${
              selected ? "text-white" : "text-rose-900 hover:bg-amber-200/60"
            } ${selected && !pill ? "bg-rose-700" : ""}`}
          >
            <Icon className="size-4 shrink-0" />
            <span className="text-center">{label(t)}</span>
          </button>
        );
      })}
    </div>
  );
};

const Credit = ({ lang, entry }) => {
  const t = LANGS[lang];
  const link =
    lang === "english"
      ? { href: "https://github.com/gita/gita", text: "gita/gita (public domain)" }
      : { href: `https://www.holy-bhagavad-gita.org/chapter/${entry.chapter}/verse/${entry.verse_no[0]}`, text: "holy-bhagavad-gita.org" };
  return (
    <p className="mt-5 border-t border-amber-700/15 pt-2 text-center font-sans text-xs text-amber-900/80">
      {t.credit} ·{" "}
      <a href={link.href} target="_blank" rel="noreferrer" className="underline decoration-amber-600/50 underline-offset-2 hover:text-rose-800">
        {link.text}
      </a>
    </p>
  );
};

// Small heading over each part; only big screens show it, since they show every part at once
const SectionTitle = ({ id, t }) => {
  const Icon = TABS[id].icon;
  return (
    <h3 className="mb-2 hidden items-center gap-2 border-b border-amber-700/15 pb-1.5 font-sans text-sm font-bold uppercase tracking-wide text-amber-800 lg:flex">
      <Icon className="size-4" />
      {TABS[id].label(t)}
    </h3>
  );
};

// Phones: the open tab's text. Big screens: every part, one under the other, in one scroll,
// so nothing hides behind a tab. Phones scroll the whole column; big screens scroll only this box.
export const TabPanel = ({ lang, tab, entry, className = "" }) => {
  const t = LANGS[lang];
  const ids = tabIdsFor(lang).filter((id) => id !== "ai");
  const shown = tab === "ai" ? ids[0] : tab;
  // Hidden on phones unless it is the open tab; always shown on big screens
  const part = (id) => (id === shown ? "" : "hidden lg:block");
  const words = ids.includes("synonyms") ? parseWords(entry.synonyms) : [];
  const panelRef = useRef(null);

  // Phones: after reading far down one part, a new tab opens at its own start, just under the tabs
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const tabs = panel?.parentElement?.querySelector('[role="tablist"]');
    if (!tabs || !tabs.offsetParent) return; // big screens: no tab bar, nothing to do
    const gap = panel.getBoundingClientRect().top - tabs.getBoundingClientRect().bottom - 8;
    if (gap < 0) panel.parentElement.scrollTop += gap;
  }, [shown]);

  return (
    <div
      ref={panelRef}
      id="tab-panel"
      role="tabpanel"
      aria-labelledby={`tab-${shown}`}
      tabIndex={0}
      className={`panel soft-scroll shrink-0 rounded-2xl px-4 py-3 sm:px-6 sm:py-4 lg:min-h-0 lg:flex-1 lg:shrink lg:overflow-y-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700 ${className}`}
    >
      <div key={`${lang}-${entry.chapter}-${entry.verse_no[0]}-${shown}`} className="enter-up font-scripture mx-auto max-w-prose space-y-0 text-rose-950 lg:space-y-7">
        {ids.includes("translation") && (
          <section className={part("translation")}>
            <SectionTitle id="translation" t={t} />
            <p className="t-lead font-medium">{entry.translation}</p>
          </section>
        )}

        <section className={part("synonyms")}>
          <SectionTitle id="synonyms" t={t} />
          <dl className="t-read grid grid-cols-[minmax(0,42%)_1fr] gap-x-4 gap-y-2 leading-snug sm:grid-cols-[auto_1fr]">
            {words.map(({ word, meaning }, i) => (
              <div key={i} className="contents">
                <dt className="word-term min-w-0 break-words font-semibold text-rose-800">{word}</dt>
                <dd className="min-w-0">{meaning}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={part("purport")}>
          <SectionTitle id="purport" t={t} />
          <div className="t-read space-y-3">
            {entry.purport.length ? entry.purport.map((para, i) => <p key={i}>{para}</p>) : <p className="italic text-amber-900">{t.noCommentary}</p>}
          </div>
        </section>

        <Credit lang={lang} entry={entry} />
      </div>
    </div>
  );
};

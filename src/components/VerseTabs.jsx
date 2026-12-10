import React, { useRef } from "react";
import { LANGS } from "../constants/i18n";
import { BookOpen, Lamp, ListWords, Sparkles } from "./Icons";

const TABS = [
  { id: "translation", icon: BookOpen, label: (t) => t.translation },
  { id: "synonyms", icon: ListWords, label: (t) => t.synonyms },
  { id: "purport", icon: Lamp, label: (t) => t.purport },
  { id: "ai", icon: Sparkles, label: (t) => t.tabAi, mobileOnly: true },
];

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
    <div ref={listRef} onKeyDown={onKeyDown} role="tablist" aria-label="Verse sections" className="flex shrink-0 gap-1 rounded-2xl sm:rounded-full border-2 border-amber-500/60 bg-amber-100/80 p-1">
      {TABS.map(({ id, icon, label, mobileOnly }) => {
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
            className={`${mobileOnly ? "lg:hidden" : ""} flex min-h-11 flex-1 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-xs leading-tight font-semibold sm:flex-row sm:gap-1.5 sm:rounded-full sm:px-2 sm:text-sm cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 ${
              selected ? "bg-rose-700 text-white shadow" : "text-rose-900 hover:bg-amber-200/70"
            }`}
          >
            <Icon className="size-4 shrink-0" />
            <span className="text-center">{label(t)}</span>
          </button>
        );
      })}
    </div>
  );
};

// Text for the open tab. Only this box scrolls; the page never does.
export const TabPanel = ({ tab, entry, className = "" }) => {
  const shown = tab === "ai" ? "translation" : tab; // on big screens AI has its own column
  const words = shown === "synonyms" ? parseWords(entry.synonyms) : [];

  return (
    <div
      key={`${entry.chapter}-${entry.verse_no[0]}-${shown}`}
      id="tab-panel"
      role="tabpanel"
      aria-labelledby={`tab-${shown}`}
      tabIndex={0}
      className={`palm-leaf purport-scroll min-h-0 flex-1 overflow-y-auto rounded-xl px-4 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 ${className}`}
    >
      <div className="font-scripture mx-auto max-w-prose text-amber-950">
        {shown === "translation" && <p className="text-lg font-semibold leading-relaxed">{entry.translation}</p>}

        {shown === "synonyms" && (
          <dl className="grid gap-x-3 gap-y-1.5 text-base leading-snug sm:grid-cols-[auto_1fr]">
            {words.map(({ word, meaning }, i) => (
              <div key={i} className="contents">
                <dt className="font-bold text-rose-900">{word}</dt>
                <dd className="mb-1 sm:mb-0">{meaning}</dd>
              </div>
            ))}
          </dl>
        )}

        {shown === "purport" && (
          <div className="space-y-3 text-base leading-[1.8]">
            {entry.purport.length ? entry.purport.map((para, i) => <p key={i}>{para}</p>) : <p>—</p>}
          </div>
        )}

        <p className="mt-4 border-t border-amber-700/20 pt-2 text-center font-sans text-xs text-amber-900">
          Text &amp; commentary: Swami Mukundananda,{" "}
          <a
            href={`https://www.holy-bhagavad-gita.org/chapter/${entry.chapter}/verse/${entry.verse_no[0]}`}
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-rose-800"
          >
            holy-bhagavad-gita.org
          </a>
        </p>
      </div>
    </div>
  );
};

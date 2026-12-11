import React, { useEffect, useRef, useState } from "react";
import { LANGS } from "../constants/i18n";
import { formatVerseNo } from "../utils/utils";
import { aiEnabled, askGemini, isBlockedQuestion, isCrisis } from "../utils/ai";
import { Heart, Info, Retry, Send, Sparkles, Spinner } from "./Icons";

const MAX_PER_MINUTE = 8;

const VerseHeading = ({ text }) => (
  <p className="flex items-center gap-2 pt-1 text-xs font-semibold text-amber-800 before:h-px before:flex-1 before:bg-amber-700/20 after:h-px after:flex-1 after:bg-amber-700/20">
    {text}
  </p>
);

// Simple guard so one visitor can't use up the daily free limit. Records the request if allowed.
const allowRequest = (sentAt) => {
  const now = Date.now();
  const recent = sentAt.filter((time) => now - time < 60_000);
  if (recent.length >= MAX_PER_MINUTE) return recent;
  recent.push(now);
  return Object.assign(recent, { allowed: true });
};

// "2.47" for a verse entry, used to group the chat by verse
const verseId = (entry) => `${entry.chapter}.${entry.verse_no[0]}`;

// Chat about the verse on screen. It stays when you move to another verse (so a slip of the
// finger does not wipe an answer); each verse's questions get a small heading. App remounts it
// (via key) only when the language changes.
const AskAi = ({ lang, entry, className = "" }) => {
  const t = LANGS[lang];
  const [question, setQuestion] = useState("");
  // { q, a, status: "loading" | "done" | "error" | "off" | "care", error }
  const [turns, setTurns] = useState([]);
  const abortRef = useRef(null);
  const sentAtRef = useRef([]);
  const listRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);


  const busy = turns.some((turn) => turn.status === "loading");
  const here = verseId(entry);
  const hereLabel = `${t.chapter} ${formatVerseNo(entry.chapter, lang)} · ${t.verse} ${formatVerseNo(entry.verse_no, lang)}`;
  const askedHere = turns.some((turn) => turn.verse === here);
  // Show verse headings once the chat covers more than one verse
  const mixed = turns.some((turn) => turn.verse !== here);

  // Keep the newest text in view while the answer streams in, and after moving to another verse
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns, here]);
  const enabled = aiEnabled && Boolean(entry);

  const updateLast = (patch) =>
    setTurns((prev) => prev.map((turn, i) => (i === prev.length - 1 ? { ...turn, ...patch } : turn)));

  const ask = async (text, { replaceLast = false } = {}) => {
    const q = text.trim();
    if (!enabled || busy || !q) return;

    // Only this verse's earlier questions go along, so answers stay about the verse on screen
    const here = verseId(entry);
    const history = turns.filter((turn) => turn.status === "done" && turn.verse === here).map(({ q: tq, a }) => ({ q: tq, a }));
    const label = `${t.chapter} ${formatVerseNo(entry.chapter, lang)} · ${t.verse} ${formatVerseNo(entry.verse_no, lang)}`;
    setTurns((prev) => [...(replaceLast ? prev.slice(0, -1) : prev), { q, a: "", status: "loading", verse: here, label }]);
    setQuestion("");

    // A person in distress gets care and a helpline straight away
    if (isCrisis(q)) {
      updateLast({ status: "care" });
      return;
    }
    // Rude or sexual words: say no straight away, without using up the AI limit
    if (isBlockedQuestion(q)) {
      updateLast({ status: "off" });
      return;
    }

    const recent = allowRequest(sentAtRef.current);
    sentAtRef.current = recent;
    if (!recent.allowed) {
      updateLast({ status: "error", error: t.aiErrors.rate_limited });
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const answer = await askGemini({
        lang,
        entry,
        history,
        question: q,
        signal: controller.signal,
        onText: (partial) => updateLast({ a: partial }),
      });
      updateLast({ a: answer, status: "done" });
    } catch (err) {
      if (err.name === "AbortError") return;
      if (err.message === "off_topic") {
        updateLast({ a: "", status: "off" });
        return;
      }
      console.error(err);
      updateLast({ status: "error", error: t.aiErrors[err.message] || t.aiErrors.generic });
    }
  };

  return (
    <section
      id="ai-panel"
      aria-labelledby="ai-title"
      className={`panel min-h-0 flex-col overflow-hidden rounded-2xl ${className}`}
    >
      {/* Phones already name it on the tab, so the heading only shows on big screens */}
      <div className="hidden shrink-0 lg:flex items-center gap-3 border-b border-amber-700/15 bg-gradient-to-r from-amber-100 via-orange-50 to-rose-50 px-4 py-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-rose-600 text-white shadow-sm">
          <Sparkles className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 id="ai-title" className="font-bold leading-tight text-rose-900">
            {t.aiTitle}
          </h2>
          <p className="truncate text-sm text-amber-900">{t.aiHint}</p>
        </div>
      </div>

      <div ref={listRef} className="soft-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3" aria-live="polite">
        {!aiEnabled ? (
          <p className="py-6 text-center italic text-amber-900">{t.aiComingSoon}</p>
        ) : (
          <>
            {turns.map((turn, i) => (
            <div key={i} className="enter-up space-y-2">
              {mixed && turn.verse !== turns[i - 1]?.verse && <VerseHeading text={turn.label} />}
              <div className="font-chat ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-rose-700 px-3 py-2 text-base text-white shadow-sm">
                <span className="sr-only">{t.you}: </span>
                {turn.q}
              </div>
              {turn.status === "care" ? (
                <div className="font-chat flex w-fit max-w-[95%] items-start gap-2 rounded-2xl rounded-bl-md border border-rose-300 bg-rose-50 px-3 py-2 text-base text-rose-950">
                  <Heart className="mt-0.5 size-5 shrink-0 text-rose-600" />
                  <p>
                    {t.care}{" "}
                    <a href="tel:14416" className="font-bold text-rose-800 underline underline-offset-2">
                      14416
                    </a>
                  </p>
                </div>
              ) : turn.status === "off" ? (
                <div className="font-chat flex w-fit max-w-[95%] items-start gap-2 rounded-2xl rounded-bl-md border border-amber-500/50 bg-amber-50 px-3 py-2 text-base text-amber-950">
                  <Info className="mt-0.5 size-5 shrink-0 text-amber-600" />
                  <p>{t.offTopic}</p>
                </div>
              ) : (
                <div className="font-chat t-read w-fit max-w-[95%] rounded-2xl rounded-bl-md border border-amber-700/15 bg-orange-50 px-3 py-2 text-rose-950">
                  <span className="sr-only">{t.answer}: </span>
                  {turn.status === "error" ? (
                    <div className="flex flex-wrap items-center gap-2 text-rose-800">
                      <span>{turn.error}</span>
                      {i === turns.length - 1 && (
                        <button
                          onClick={() => ask(turn.q, { replaceLast: true })}
                          aria-label={t.retry}
                          title={t.retry}
                          className="inline-flex min-h-9 items-center gap-1 rounded-full border border-rose-700 px-3 text-sm font-semibold cursor-pointer hover:bg-rose-50"
                        >
                          <Retry className="size-4" />
                        </button>
                      )}
                    </div>
                  ) : turn.a ? (
                    <p className="whitespace-pre-line">{turn.a}</p>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-amber-800">
                      <Spinner className="size-4" /> {t.aiLoading}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
            {!askedHere && (
              <div className="enter-up space-y-2">
                {mixed && <VerseHeading text={hereLabel} />}
                <p className="text-center text-sm text-amber-900">{t.aiReady}</p>
                {t.suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => ask(s)}
                    className="font-chat flex w-full min-h-11 items-center gap-2 rounded-xl border border-amber-600/35 bg-orange-50/70 px-3 py-2 text-left text-base text-rose-950 cursor-pointer transition-[background-color,border-color,transform] duration-200 hover:-translate-y-px hover:border-amber-600/70 hover:bg-amber-100 motion-reduce:hover:translate-y-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700"
                  >
                    <Sparkles className="size-4 shrink-0 text-amber-600" />
                    {s}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        {turns.some((turn) => turn.status === "done") && <p className="text-center text-xs text-amber-800">{t.aiNote}</p>}
      </div>

      <form
        className="flex shrink-0 items-end gap-2 border-t border-amber-700/15 bg-orange-50/60 p-2"
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
      >
        <label htmlFor="question" className="sr-only">
          {t.askLabel}
        </label>
        <textarea
          id="question"
          rows={1}
          maxLength={500}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              ask(question);
            }
          }}
          disabled={!enabled}
          placeholder={t.askPlaceholder}
          className="font-chat max-h-24 min-h-11 flex-1 resize-none rounded-xl border border-amber-700/35 bg-white px-3 py-2 text-base text-rose-950 placeholder:text-amber-800/70 transition-colors focus:outline-none focus-visible:border-rose-700 focus-visible:ring-2 focus-visible:ring-rose-700/30 disabled:opacity-50 [field-sizing:content]"
        />
        <button
          type="submit"
          disabled={!enabled || busy || !question.trim()}
          aria-label={t.ask}
          title={t.ask}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-500 to-rose-700 text-white shadow-md cursor-pointer transition-[opacity,transform] duration-200 hover:scale-105 active:scale-95 motion-reduce:hover:scale-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700 focus-visible:ring-offset-2"
        >
          {busy ? <Spinner className="size-5" /> : <Send className="size-5" />}
        </button>
      </form>
    </section>
  );
};

export default AskAi;

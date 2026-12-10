import React, { useEffect, useRef, useState } from "react";
import { LANGS } from "../constants/i18n";
import { aiEnabled, askGemini } from "../utils/ai";
import { Retry, Send, Sparkles, Spinner } from "./Icons";

const MAX_PER_MINUTE = 8;

// Simple guard so one visitor can't use up the daily free limit. Records the request if allowed.
const allowRequest = (sentAt) => {
  const now = Date.now();
  const recent = sentAt.filter((time) => now - time < 60_000);
  if (recent.length >= MAX_PER_MINUTE) return recent;
  recent.push(now);
  return Object.assign(recent, { allowed: true });
};

// Chat about the verse on screen. App remounts it (via key) when the verse or language changes.
const AskAi = ({ lang, entry, className = "" }) => {
  const t = LANGS[lang];
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState([]); // { q, a, status: "loading" | "done" | "error", error }
  const abortRef = useRef(null);
  const sentAtRef = useRef([]);
  const listRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Keep the newest text in view while the answer streams in
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns]);

  const busy = turns.some((turn) => turn.status === "loading");
  const enabled = aiEnabled && Boolean(entry);

  const updateLast = (patch) =>
    setTurns((prev) => prev.map((turn, i) => (i === prev.length - 1 ? { ...turn, ...patch } : turn)));

  const ask = async (text, { replaceLast = false } = {}) => {
    const q = text.trim();
    if (!enabled || busy || !q) return;

    const history = turns.filter((turn) => turn.status === "done").map(({ q: tq, a }) => ({ q: tq, a }));
    setTurns((prev) => [...(replaceLast ? prev.slice(0, -1) : prev), { q, a: "", status: "loading" }]);
    setQuestion("");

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
      console.error(err);
      updateLast({ status: "error", error: t.aiErrors[err.message] || t.aiErrors.generic });
    }
  };

  return (
    <section
      id="ai-panel"
      aria-labelledby="ai-title"
      className={`min-h-0 flex-col overflow-hidden rounded-xl border-2 border-rose-700/50 bg-white/85 shadow-lg ${className}`}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-amber-300 bg-gradient-to-r from-amber-100 to-rose-100 px-4 py-2">
        <Sparkles className="size-5 text-rose-700" />
        <div className="min-w-0">
          <h2 id="ai-title" className="font-bold text-rose-900 leading-tight">
            {t.aiTitle}
          </h2>
          <p className="text-xs text-amber-900 truncate">{t.aiHint}</p>
        </div>
      </div>

      <div ref={listRef} className="purport-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3" aria-live="polite">
        {!aiEnabled ? (
          <p className="py-6 text-center italic text-amber-900">{t.aiComingSoon}</p>
        ) : !entry ? (
          <p className="py-6 text-center italic text-amber-900">{t.aiEmpty}</p>
        ) : turns.length === 0 ? (
          <div className="space-y-2">
            <p className="text-center text-sm italic text-amber-900">{t.aiReady}</p>
            {t.suggestions.map((s) => (
              <button
                key={s}
                onClick={() => ask(s)}
                className="flex w-full min-h-11 items-center gap-2 rounded-lg border border-amber-400 bg-orange-50 px-3 py-2 text-left text-base text-amber-950 cursor-pointer transition-colors hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
              >
                <Sparkles className="size-4 shrink-0 text-amber-600" />
                {s}
              </button>
            ))}
          </div>
        ) : (
          turns.map((turn, i) => (
            <div key={i} className="space-y-2">
              <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-rose-700 px-3 py-2 text-base text-white">
                <span className="sr-only">{t.you}: </span>
                {turn.q}
              </div>
              <div className="palm-leaf font-scripture w-fit max-w-[95%] rounded-2xl rounded-bl-sm px-3 py-2 text-base leading-relaxed text-amber-950">
                <span className="sr-only">{t.answer}: </span>
                {turn.status === "error" ? (
                  <div className="flex flex-wrap items-center gap-2 text-rose-800">
                    <span>{turn.error}</span>
                    {i === turns.length - 1 && (
                      <button
                        onClick={() => ask(turn.q, { replaceLast: true })}
                        aria-label="Try again"
                        className="inline-flex min-h-9 items-center gap-1 rounded-full border border-rose-700 px-3 text-sm font-semibold cursor-pointer hover:bg-rose-50"
                      >
                        <Retry className="size-4" />
                      </button>
                    )}
                  </div>
                ) : turn.a ? (
                  <p className="whitespace-pre-line">{turn.a}</p>
                ) : (
                  <span className="inline-flex items-center gap-2 italic text-amber-800">
                    <Spinner className="size-4" /> {t.aiLoading}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
        {turns.some((turn) => turn.status === "done") && (
          <p className="text-center text-xs text-amber-800">{t.aiNote}</p>
        )}
      </div>

      <form
        className="flex shrink-0 items-end gap-2 border-t border-amber-300 bg-orange-50/80 p-2"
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
          className="max-h-24 min-h-11 flex-1 resize-none rounded-lg border-2 border-amber-500 bg-white px-3 py-2 text-base text-amber-950 placeholder:text-amber-700 focus:outline-none focus-visible:border-rose-600 disabled:opacity-50 [field-sizing:content]"
        />
        <button
          type="submit"
          disabled={!enabled || busy || !question.trim()}
          aria-label={t.ask}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-600 to-rose-700 text-white shadow-md cursor-pointer transition-opacity hover:from-amber-700 hover:to-rose-800 disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
        >
          {busy ? <Spinner className="size-5" /> : <Send className="size-5" />}
        </button>
      </form>
    </section>
  );
};

export default AskAi;

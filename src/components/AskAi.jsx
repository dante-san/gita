import React, { useEffect, useRef, useState } from "react";
import AiExplanation from "./AiExplanation";
import { LANGS } from "../constants/i18n";

const AI_URL = (import.meta.env.VITE_AI_URL || "").replace(/\/$/, "");

// The model sometimes adds markdown even when told not to; show it as plain text.
const plain = (text) =>
  text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/^\s*[*-]\s+/gm, "• ")
    .trim();

// App remounts this (via key) when the verse or language changes, which clears the old answer.
const AskAi = ({ lang, entry }) => {
  const t = LANGS[lang];
  const [question, setQuestion] = useState("");
  const [state, setState] = useState({ status: "idle", answer: "", error: "" });
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const enabled = Boolean(AI_URL && entry);
  const busy = state.status === "loading";

  const ask = async (text) => {
    const q = text.trim();
    if (!enabled || busy || !q) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ status: "loading", answer: "", error: "" });

    try {
      const res = await fetch(`${AI_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, chapter: entry.chapter, verse: entry.verse_no[0], question: q }),
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.answer) throw new Error(data.error || "generic");
      setState({ status: "answer", answer: plain(data.answer), error: "" });
    } catch (err) {
      if (err.name === "AbortError") return;
      console.error(err);
      setState({ status: "error", answer: "", error: t.aiErrors[err.message] || t.aiErrors.generic });
    }
  };

  const message = !AI_URL
    ? t.aiComingSoon
    : !entry
      ? t.aiEmpty
      : state.status === "loading"
        ? t.aiLoading
        : state.status === "error"
          ? state.error
          : t.aiReady;

  return (
    <div className="bg-white/80 rounded-lg p-3 shadow-lg border-2 border-rose-600 md:h-full flex flex-col">
      <div className="text-center mb-2 flex-shrink-0">
        <h2 className="font-crimson font-bold text-lg text-rose-900 embossed mb-0.5">🔥 {t.aiTitle}</h2>
        <p className="font-crimson text-xs text-amber-800 italic">{t.aiHint}</p>
      </div>

      <form
        className="flex-shrink-0"
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
      >
        <label htmlFor="question" className="block text-rose-900 font-crimson font-semibold text-xs mb-1">
          {t.askLabel}
        </label>
        <textarea
          id="question"
          rows="2"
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
          className="w-full px-2 py-1.5 border-2 border-amber-500 rounded bg-orange-50 focus:outline-none focus:border-rose-600 text-sm font-crimson text-amber-900 resize-none shadow-inner disabled:opacity-50"
        ></textarea>

        <div className="flex flex-wrap gap-1 my-1">
          {t.suggestions.map((s) => (
            <button
              key={s}
              type="button"
              disabled={!enabled || busy}
              onClick={() => {
                setQuestion(s);
                ask(s);
              }}
              className="text-xs font-crimson px-2 py-0.5 rounded-full border border-amber-500 bg-orange-50 text-amber-900 hover:bg-amber-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {s}
            </button>
          ))}
        </div>

        <button
          type="submit"
          disabled={!enabled || busy || !question.trim()}
          className="w-full cursor-pointer bg-gradient-to-r from-amber-700 to-rose-700 hover:from-amber-800 hover:to-rose-800 text-white font-crimson font-bold text-base py-1.5 rounded-lg shadow-xl border-2 border-rose-900 mb-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          💬 {busy ? t.aiLoading : t.ask}
        </button>
      </form>

      <AiExplanation title={t.answer} status={state.status} answer={state.answer} message={message} />

      {state.status === "answer" && <p className="text-[11px] text-amber-800 text-center mt-1 font-crimson">{t.aiNote}</p>}
    </div>
  );
};

export default AskAi;

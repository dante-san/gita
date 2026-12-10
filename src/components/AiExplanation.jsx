import React from "react";

// Shows the AI answer area: a hint, "writing..." text, the answer or an error.
const AiExplanation = ({ title, status, answer, message }) => {
  return (
    <div className="palm-leaf rounded-lg p-3 md:flex-1 overflow-y-auto min-h-[10rem] md:min-h-0" aria-live="polite">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-lg">🙏</span>
        <h3 className="font-crimson font-bold text-sm text-amber-900">{title}</h3>
      </div>
      <div className="font-crimson text-sm text-amber-950 leading-relaxed">
        {status === "answer" ? (
          <p className="whitespace-pre-line">{answer}</p>
        ) : (
          <p className={`italic ${status === "error" ? "text-rose-800" : "text-amber-800"}`}>
            {status === "loading" ? "⏳ " : ""}
            {message}
          </p>
        )}
      </div>
    </div>
  );
};

export default AiExplanation;

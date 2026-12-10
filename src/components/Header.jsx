import React from "react";
import { LANGS } from "../constants/i18n";

const Header = ({ lang, onLangChange }) => {
  return (
    <header className="text-center mb-2 flex-shrink-0 relative">
      <div className="flex justify-center md:absolute md:right-0 md:top-0 gap-1 mb-2 md:mb-0" role="group" aria-label="Language">
        {Object.entries(LANGS).map(([key, l]) => (
          <button
            key={key}
            onClick={() => onLangChange(key)}
            aria-pressed={lang === key}
            className={`px-3 py-0.5 rounded-full text-sm font-semibold border-2 cursor-pointer transition-colors ${
              lang === key
                ? "bg-rose-700 text-white border-rose-900"
                : "bg-orange-50 text-rose-900 border-amber-500 hover:bg-amber-100"
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>
      <h1 className="font-decorative text-2xl md:text-3xl font-bold text-amber-900 embossed mb-1">🕉 {LANGS[lang].title}</h1>
      <p className="font-crimson text-sm md:text-base text-rose-900 italic">Search • Explore • Understand the Eternal Wisdom</p>
    </header>
  );
};

export default Header;

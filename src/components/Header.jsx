import React from "react";
import { LANGS } from "../constants/i18n";
import VersePicker from "./VersePicker";

const Header = ({ lang, onLangChange, chapter, verse, onPick }) => {
  const t = LANGS[lang];
  return (
    <header className="shrink-0 flex flex-wrap items-center gap-x-4 gap-y-2 px-3 pt-2 pb-2 lg:px-6 lg:pt-3">
      <div className="flex min-w-0 flex-1 basis-0 items-center gap-2 lg:flex-none lg:basis-auto lg:mr-auto">
        <span
          aria-hidden="true"
          className="om-badge font-om grid size-11 shrink-0 place-items-center rounded-full pt-1 text-[1.75rem] leading-none text-white lg:size-12 lg:text-[2rem] short:size-9 short:text-2xl"
        >
          ॐ
        </span>
        <div className="min-w-0">
          <h1 className="font-title truncate text-xl font-bold leading-tight text-rose-900 lg:text-2xl">{t.title}</h1>
          <p className="font-scripture truncate text-xs leading-tight text-amber-800 sm:text-sm short:hidden">{t.shanti}</p>
        </div>
      </div>

      <VersePicker
        lang={lang}
        chapter={chapter}
        verse={verse}
        onPick={onPick}
        className="order-last w-full lg:order-none lg:w-[30rem] short:order-none short:w-auto short:flex-[2]"
      />

      <div className="flex shrink-0 rounded-full border-2 border-amber-600 bg-orange-50 p-0.5" role="group" aria-label="Language">
        {Object.entries(LANGS).map(([key, l]) => (
          <button
            key={key}
            onClick={() => onLangChange(key)}
            aria-pressed={lang === key}
            className={`min-h-10 rounded-full px-3 text-sm font-semibold cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 ${
              lang === key ? "bg-rose-700 text-white shadow" : "text-rose-900 hover:bg-amber-100"
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>
    </header>
  );
};

export default Header;

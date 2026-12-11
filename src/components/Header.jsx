import React from "react";
import { LANGS } from "../constants/i18n";
import VersePicker from "./VersePicker";
import TempleScene from "./TempleScene";

const pill =
  "min-h-10 rounded-full px-3 text-sm font-semibold cursor-pointer transition-colors duration-200 " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700 focus-visible:ring-offset-1";

const LanguageSwitch = ({ lang, onChange }) => {
  const t = LANGS[lang];
  return (
    <>
      {/* Phones: a plain dropdown saves room */}
      <label className="sm:hidden">
        <span className="sr-only">{t.language}</span>
        <select
          value={lang}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 rounded-full border border-amber-700/40 bg-white/80 px-3 text-sm font-semibold text-rose-900 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700"
        >
          {Object.entries(LANGS).map(([key, l]) => (
            <option key={key} value={key}>
              {l.label}
            </option>
          ))}
        </select>
      </label>
      <div
        className="hidden shrink-0 rounded-full border border-amber-700/30 bg-white/70 p-1 shadow-sm sm:flex"
        role="group"
        aria-label={t.language}
      >
        {Object.entries(LANGS).map(([key, l]) => (
          <button
            key={key}
            lang={l.code}
            onClick={() => onChange(key)}
            aria-pressed={lang === key}
            className={`${pill} ${lang === key ? "bg-rose-700 text-white shadow" : "text-rose-900 hover:bg-amber-100"}`}
          >
            {l.label}
          </button>
        ))}
      </div>
    </>
  );
};

const TextSize = ({ t, textSize }) => (
  <>
    {/* Phones: one button that steps through the three sizes */}
    <button
      onClick={textSize.canGrow ? textSize.larger : textSize.reset}
      aria-label={`${t.textSize}: ${textSize.level} / 3`}
      title={t.textSize}
      className={`${pill} grid size-10 place-items-center border border-amber-700/30 bg-white/80 px-0 font-crimson text-rose-900 shadow-sm sm:hidden`}
    >
      <span aria-hidden="true">
        A<span className="text-xs">A</span>
      </span>
    </button>
    <TextSizeButtons t={t} textSize={textSize} />
  </>
);

const TextSizeButtons = ({ t, textSize }) => (
  <div className="hidden shrink-0 rounded-full border border-amber-700/30 bg-white/70 p-1 shadow-sm sm:flex" role="group" aria-label={t.textSize}>
    <button
      onClick={textSize.smaller}
      disabled={!textSize.canShrink}
      aria-label={t.smaller}
      title={t.smaller}
      className={`${pill} px-2.5 font-crimson text-rose-900 hover:bg-amber-100 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent`}
    >
      A<span aria-hidden="true">−</span>
    </button>
    <button
      onClick={textSize.larger}
      disabled={!textSize.canGrow}
      aria-label={t.larger}
      title={t.larger}
      className={`${pill} px-2.5 font-crimson text-lg text-rose-900 hover:bg-amber-100 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent`}
    >
      A<span aria-hidden="true">+</span>
    </button>
  </div>
);

const Header = ({ lang, onLangChange, chapter, verse, onPick, textSize }) => {
  const t = LANGS[lang];
  return (
    <header className="sky relative shrink-0 overflow-hidden">
      {/* stars, only seen in the cosmic mood */}
      <div aria-hidden="true" className="stars pointer-events-none absolute inset-0" />
      {/* sun and its slowly turning rays, behind the temple */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-[-3.5rem] size-64 lg:-top-28 lg:left-[-2rem] lg:size-80">
        <div className="sun-rays absolute inset-0 rounded-full" />
        <div className="sun absolute inset-8 rounded-full" />
      </div>

      <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2 px-3 pt-2 pb-2.5 lg:flex-nowrap lg:px-6 lg:pt-2.5">
        <div className="flex min-w-0 flex-1 basis-0 items-end gap-2 lg:flex-none lg:basis-auto lg:mr-auto">
          <TempleScene className="-mb-2.5 h-16 w-14 shrink-0 overflow-visible lg:h-24 lg:w-20 short:h-11 short:w-10" />
          <div className="min-w-0 pb-0.5">
            {/* Phones get the short name so it is never cut off */}
            <h1 className="font-title sky-ink text-lg font-bold leading-tight sm:truncate sm:text-xl lg:text-[1.75rem]">
              <span className="sm:hidden">{t.shortTitle}</span>
              <span className="hidden sm:inline">{t.title}</span>
            </h1>
            <p className="font-scripture sky-ink-soft hidden truncate text-xs leading-tight sm:block sm:text-sm short:hidden">
              <span className="font-om" aria-hidden="true">
                ॐ{" "}
              </span>
              {t.shanti.replace(/^\S+\s/, "")}
            </p>
          </div>
        </div>

        <VersePicker
          lang={lang}
          chapter={chapter}
          verse={verse}
          onPick={onPick}
          className="order-last w-full lg:order-none lg:w-[28rem] short:order-none short:w-auto short:flex-[2]"
        />

        <div className="flex shrink-0 items-center gap-2">
          <TextSize t={t} textSize={textSize} />
          <LanguageSwitch lang={lang} onChange={onLangChange} />
        </div>
      </div>
    </header>
  );
};

export default Header;

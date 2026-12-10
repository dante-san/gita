import React from "react";
import { LANGS } from "../constants/i18n";
import { formatVerse, formatVerseNo } from "../utils/utils";

const Shell = ({ children, className = "" }) => (
  <section className="relative md:flex-1 md:min-h-0 overflow-hidden">
    <div className="verse-mandala"></div>
    <div
      className={`relative z-10 bg-gradient-to-br from-amber-100 via-orange-50 to-rose-100 rounded-lg p-3 shadow-2xl border-4 border-double border-amber-700 md:h-full ${className}`}
    >
      {children}
    </div>
  </section>
);

const Section = ({ icon, title, children, last = false }) => (
  <div className={last ? "" : "mb-2 pb-2 border-b border-amber-400"}>
    <div className="flex items-center gap-1 mb-1">
      <span className="text-xs">{icon}</span>
      <h3 className="font-crimson text-sm font-extrabold text-amber-900">{title}</h3>
    </div>
    {children}
  </div>
);

const NavButton = ({ onClick, label }) => (
  <button
    onClick={onClick ?? undefined}
    disabled={!onClick}
    className="bg-rose-600 hover:bg-rose-800 text-white px-3 py-0.5 rounded-full font-crimson font-bold text-sm shadow-lg cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-rose-600"
  >
    {label}
  </button>
);

const DisplayBox = ({ lang, entry, loading, error, onRetry, onPrevious, onNext }) => {
  const t = LANGS[lang];

  if (!entry) {
    return (
      <Shell className="min-h-[12rem] flex flex-col items-center justify-center gap-2">
        {loading ? (
          <p className="font-crimson text-lg text-amber-900">⏳ {t.loading}</p>
        ) : error ? (
          <>
            <p className="font-crimson text-lg text-rose-900 text-center">{t.loadError}</p>
            <button
              onClick={onRetry}
              className="bg-rose-600 hover:bg-rose-800 text-white px-4 py-1 rounded-full font-crimson font-bold text-sm cursor-pointer"
            >
              ↻
            </button>
          </>
        ) : (
          <p className="font-crimson text-lg text-amber-900 text-center">🔍 {t.empty}</p>
        )}
      </Shell>
    );
  }

  return (
    <Shell className={`flex flex-col md:overflow-hidden transition-opacity ${loading ? "opacity-60" : ""}`}>
      <div className="flex items-center justify-between gap-2 mb-2 flex-shrink-0">
        <NavButton onClick={onPrevious} label={`⏮ ${t.prev}`} />

        <div className="flex flex-col gap-1 items-center text-center">
          <span className="inline-block bg-rose-700 text-white px-3 py-0.5 rounded-full font-crimson font-bold text-xs shadow-lg">
            {t.chapter} {formatVerseNo(entry.chapter, lang)} • {t.verse} {formatVerseNo(entry.verse_no, lang)}
          </span>
          <span className="inline-block bg-rose-700 text-white px-2 py-0.5 rounded-full font-crimson font-semibold text-xs shadow-lg">
            {entry.chapter_name}
          </span>
        </div>

        <NavButton onClick={onNext} label={`${t.next} ⏭`} />
      </div>

      {/* Everything below the nav scrolls together on bigger screens */}
      <div className="md:flex-1 md:min-h-0 md:overflow-y-auto purport-scroll pr-1">
        {/* Sanskrit Verse */}
        <div className="mb-2 pb-2 border-b border-amber-400">
          <p className="text-center text-base font-semibold text-rose-900 leading-snug font-crimson whitespace-pre-line">
            {formatVerse(entry.verse)}
          </p>
          {entry.audio_link && (
            <audio
              key={entry.audio_link}
              controls
              preload="none"
              src={entry.audio_link}
              className="mx-auto mt-2 h-8 w-full max-w-xs"
              aria-label={t.listen}
            />
          )}
        </div>

        <Section icon="📖" title={t.synonyms}>
          <p className="text-sm font-semibold text-amber-950 leading-snug font-crimson">{entry.synonyms}</p>
        </Section>

        <Section icon="📜" title={t.translation}>
          <p className="text-sm text-amber-950 leading-snug font-crimson font-bold">{entry.translation}</p>
        </Section>

        {entry.purport.length > 0 && (
          <Section icon="✨" title={t.purport} last>
            <div className="bg-gradient-to-br from-yellow-50 to-orange-100 rounded-lg p-3 shadow-lg border-2 border-amber-500 space-y-2">
              {entry.purport.map((para, i) => (
                <p key={i} className="text-sm text-amber-950 leading-relaxed font-crimson">
                  {para}
                </p>
              ))}
            </div>
          </Section>
        )}

        <p className="text-[11px] text-amber-800 text-center mt-2 font-crimson">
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
    </Shell>
  );
};

export default DisplayBox;

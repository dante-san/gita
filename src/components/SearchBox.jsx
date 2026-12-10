import React, { useState } from "react";
import { chaptersData, verseCount } from "../constants/gitaData";
import { LANGS } from "../constants/i18n";
import { toNativeDigits } from "../utils/utils";

// Keeps its own draft choice; App remounts it (via key) when the shown verse changes.
const SearchBox = ({ lang, chapter: currentChapter, verse: currentVerse, onSearch }) => {
  const t = LANGS[lang];
  const [chapter, setChapter] = useState(currentChapter ? String(currentChapter) : "");
  const [verse, setVerse] = useState(currentVerse ? String(currentVerse) : "");

  const maxVerses = chapter ? verseCount(Number(chapter)) : 0;

  const submitSearch = (e) => {
    e.preventDefault();
    if (chapter && verse) onSearch(Number(chapter), Number(verse));
  };

  return (
    <section className="relative z-10 flex-shrink-0">
      <form onSubmit={submitSearch} className="bg-white/80 rounded-lg p-3 shadow-lg border-2 border-amber-600">
        <h2 className="font-decorative text-lg text-amber-900 text-center mb-2 embossed">🔍 Search Verses</h2>

        <div className="grid grid-cols-2 gap-2 mb-2">
          <div>
            <label htmlFor="chapter" className="block text-rose-900 font-crimson font-semibold text-xs mb-1">
              {t.chapter} (Chapter)
            </label>
            <select
              id="chapter"
              value={chapter}
              onChange={(e) => {
                setChapter(e.target.value);
                setVerse("");
              }}
              className="w-full px-2 py-1.5 border-2 border-amber-500 rounded bg-orange-50 focus:outline-none focus:border-rose-600 text-sm font-crimson text-amber-900 shadow-inner cursor-pointer"
            >
              <option value="">{t.selectChapter}</option>
              {chaptersData.chapters.map((ch) => (
                <option key={ch.number} value={ch.number}>
                  {toNativeDigits(ch.number, lang)}. {ch[t.chapterKey]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="verse" className="block text-rose-900 font-crimson font-semibold text-xs mb-1">
              {t.verse} (Verse)
            </label>
            <select
              id="verse"
              value={verse}
              onChange={(e) => setVerse(e.target.value)}
              disabled={!chapter}
              className="w-full px-2 py-1.5 border-2 border-amber-500 rounded bg-orange-50 focus:outline-none focus:border-rose-600 text-sm font-crimson text-amber-900 shadow-inner cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">{t.selectVerse}</option>
              {Array.from({ length: maxVerses }, (_, i) => i + 1).map((v) => (
                <option key={v} value={v}>
                  {t.verse} {toNativeDigits(v, lang)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="w-full cursor-pointer bg-gradient-to-r from-rose-700 to-amber-700 hover:from-rose-800 hover:to-amber-800 text-white font-crimson font-bold text-base py-1.5 rounded-lg shadow-xl border-2 border-amber-900 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={!chapter || !verse}
        >
          🕉️ {t.search}
        </button>

        {chapter && (
          <p className="text-xs text-amber-800 text-center mt-2 font-crimson">
            {t.chapterHasVerses(toNativeDigits(maxVerses, lang))}
          </p>
        )}
      </form>
    </section>
  );
};

export default SearchBox;

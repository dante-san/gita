// Verse data lives in public/data/<lang>/<chapter>.json and is served from this
// same site, so there are no CORS problems and no outside API to go down.
import { TOTAL_CHAPTERS, verseCount } from "../constants/gitaData";

const cache = new Map();

const getChapter = (lang, chapter) => {
  const key = `${lang}/${chapter}`;
  if (!cache.has(key)) {
    const request = fetch(`${import.meta.env.BASE_URL}data/${key}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`Could not load ${key} (status ${res.status})`);
        return res.json();
      })
      .catch((err) => {
        cache.delete(key); // allow a retry
        throw err;
      });
    cache.set(key, request);
  }
  return cache.get(key);
};

export const getVerse = async (lang, chapter, verse) => {
  const ready = preloadedVerse(lang, chapter, verse);
  if (ready) return ready; // no need to download the chapter for it
  const data = await getChapter(lang, chapter);
  const entry = data.verses.find((v) => v.verse_no.includes(verse));
  if (!entry) throw new Error(`Verse ${chapter}.${verse} not found`);
  return { ...entry, chapter, chapter_name: data.chapter_name };
};

const savingData = () => {
  const c = navigator.connection;
  return Boolean(c?.saveData || /(^|-)2g$/.test(c?.effectiveType || ""));
};

/**
 * Gets the chapters a reader is likely to turn to next: this one, and the one before or after it
 * when they are near its edge. Not for readers who save data or are on very slow internet.
 */
export const getNearby = (lang, chapter, verse) => {
  if (savingData()) return;
  const NEAR = 3; // verses
  const wanted = [chapter];
  if (verse > verseCount(chapter) - NEAR && chapter < TOTAL_CHAPTERS) wanted.push(chapter + 1);
  if (verse <= NEAR && chapter > 1) wanted.push(chapter - 1);
  wanted.forEach((c) => getChapter(lang, c).catch(() => {}));
};

// Each verse page carries its own verse (window.__GITA__, written by scripts/prerender.mjs),
// so the first screen shows it straight away instead of a "loading" message.
export const preloadedVerse = (lang, chapter, verse) => {
  const pre = typeof window !== "undefined" ? window.__GITA__ : null;
  if (!pre || pre.lang !== lang || pre.entry.chapter !== chapter || !pre.entry.verse_no.includes(verse)) return null;
  return pre.entry;
};

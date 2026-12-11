// Verse data lives in public/data/<lang>/<chapter>.json and is served from this
// same site, so there are no CORS problems and no outside API to go down.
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
  const data = await getChapter(lang, chapter);
  const entry = data.verses.find((v) => v.verse_no.includes(verse));
  if (!entry) throw new Error(`Verse ${chapter}.${verse} not found`);
  return { ...entry, chapter, chapter_name: data.chapter_name };
};

// Warm the cache so moving into the next chapter is instant
export const prefetchChapter = (lang, chapter) => {
  getChapter(lang, chapter).catch(() => {});
};

// Each verse page carries its own verse (window.__GITA__, written by scripts/prerender.mjs),
// so the first screen shows it straight away instead of a "loading" message.
export const preloadedVerse = (lang, chapter, verse) => {
  const pre = typeof window !== "undefined" ? window.__GITA__ : null;
  if (!pre || pre.lang !== lang || pre.entry.chapter !== chapter || !pre.entry.verse_no.includes(verse)) return null;
  return pre.entry;
};

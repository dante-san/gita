// Search across one language's verses, using public/data/<lang>/index.json
// (built by scripts/search-index.mjs). Loaded only when someone opens search.
import { todayStamp } from "./library.js";
import { TOTAL_CHAPTERS, verseCount } from "../constants/gitaData.js";

const cache = new Map();

export const loadIndex = (lang) => {
  if (!cache.has(lang)) {
    const request = fetch(`${import.meta.env.BASE_URL}data/${lang}/index.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`index ${res.status}`);
        return res.json();
      })
      .then((rows) =>
        rows.map(([chapter, verseNo, meaning, words, text]) => {
          const row = { chapter, verseNo, meaning, words, text };
          row.hay = [fold(meaning), fold(words), fold(text)];
          return row;
        }),
      )
      .catch((err) => {
        cache.delete(lang);
        throw err;
      });
    cache.set(lang, request);
  }
  return cache.get(lang);
};

// Lower case, no accent marks (so "karma" finds "karmā"), no invisible joiners
export const fold = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ‌‍]/g, "")
    .toLowerCase();

// "2.47" or "2 47" goes straight to that verse
// Odia (୦-୯) and Telugu (౦-౯) digits count too
const toLatinDigits = (q) => q.replace(/[୦-୯]/g, (d) => d.charCodeAt(0) - 0x0b66).replace(/[౦-౯]/g, (d) => d.charCodeAt(0) - 0x0c66);
const asVerse = (q) => {
  const m = toLatinDigits(q).trim().match(/^(\d{1,2})\s*[.:\s]\s*(\d{1,2})$/);
  return m ? { chapter: Number(m[1]), verse: Number(m[2]) } : null;
};

export function searchVerses(rows, query, limit = 60) {
  const direct = asVerse(query);
  if (direct) {
    const row = rows.find((r) => r.chapter === direct.chapter && r.verseNo.includes(direct.verse));
    return row ? [row] : [];
  }
  const words = fold(query).split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  const found = [];
  for (const row of rows) {
    let score = 0;
    let all = true;
    for (const w of words) {
      const [meaning, wordList, text] = row.hay;
      const s = (meaning.includes(w) ? 3 : 0) + (wordList.includes(w) ? 2 : 0) + (text.includes(w) ? 1 : 0);
      if (!s) {
        all = false;
        break;
      }
      // a whole-word match in the meaning counts more than part of a longer word
      score += s + (new RegExp(`(^|[^\\p{L}\\p{M}])${escape(w)}($|[^\\p{L}\\p{M}])`, "u").test(meaning) ? 2 : 0);
    }
    if (all) found.push({ row, score });
  }
  found.sort((a, b) => b.score - a.score || a.row.chapter - b.row.chapter || a.row.verseNo[0] - b.row.verseNo[0]);
  return found.slice(0, limit).map((f) => f.row);
}

export const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The same verse for everyone on the same day, in every language. Chapter 1 (mostly the armies
// being described) and very long verses are left out, so the day's verse always says something
// to carry along.
export function verseOfTheDay(rows) {
  const all = [];
  for (let c = 2; c <= TOTAL_CHAPTERS; c++) for (let v = 1; v <= verseCount(c); v++) all.push([c, v]);
  let h = 2166136261;
  for (const ch of `gita-${todayStamp()}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const start = (h >>> 0) % all.length;
  for (let k = 0; k < all.length; k++) {
    const [c, v] = all[(start + k * 7) % all.length];
    const row = rows.find((r) => r.chapter === c && r.verseNo.includes(v));
    if (row && row.meaning.length >= 50 && row.meaning.length <= 380) return row;
  }
  return rows[0];
}

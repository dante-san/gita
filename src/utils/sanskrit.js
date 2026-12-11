// The shloka of a verse, for the share picture and read mode. Odia and Telugu: the verse as the
// app shows it. English has no verse text, so the shloka comes in Devanagari from
// data/sanskrit.json (made at build time by scripts/search-index.mjs), drawn with its own font.
import sanskritFontUrl from "@fontsource/tiro-devanagari-sanskrit/files/tiro-devanagari-sanskrit-devanagari-400-normal.woff2?url";

export const SHLOKA_FONT = {
  odia: '"Noto Sans Oriya", sans-serif',
  telugu: '"Noto Sans Telugu", sans-serif',
  english: '"Gita Sanskrit", serif',
};

let sanskrit;
export const loadSanskrit = () => {
  sanskrit ??= Promise.all([
    fetch(`${import.meta.env.BASE_URL}data/sanskrit.json`).then((r) => (r.ok ? r.json() : {})),
    new FontFace("Gita Sanskrit", `url(${sanskritFontUrl})`).load().then((f) => document.fonts.add(f)),
  ])
    .then(([text]) => text)
    .catch(() => {
      sanskrit = undefined; // try again next time
      return {};
    });
  return sanskrit;
};

const tidy = (text) =>
  String(text || "")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();

// row: { chapter, verseNo: [n, …], text (the verse, lines split by \n) }
export const shlokaFor = async (lang, row) => {
  if (lang === "english") return (await loadSanskrit())[`${row.chapter}.${row.verseNo[0]}`] || "";
  return tidy(row.text);
};

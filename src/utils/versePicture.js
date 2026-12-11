// Make a verse's share picture and share it with a link back to the site. Used by the share
// button on the verse and by the search sheet. Loaded only when someone is about to share.
import toast from "react-hot-toast";
import { LANGS } from "../constants/i18n";
import { SHARE_PICTURE, SITE_ORIGIN } from "../constants/site";
import { chaptersData } from "../constants/gitaData";
import { buildPath } from "./route";
import { formatVerseNo } from "./utils";
import { canvasToFile, drawVerseCard } from "./todayCard";
import sanskritFontUrl from "@fontsource/tiro-devanagari-sanskrit/files/tiro-devanagari-sanskrit-devanagari-400-normal.woff2?url";

// --- The shloka for the "v2" Shloka card -------------------------------------------------------
// Odia and Telugu: the verse as the app shows it. English has no verse text, so the shloka comes
// in Devanagari from data/sanskrit.json (made at build time by scripts/search-index.mjs).
const SHLOKA_FONT = {
  odia: '"Noto Sans Oriya", sans-serif',
  telugu: '"Noto Sans Telugu", sans-serif',
  english: '"Gita Sanskrit", serif',
};
let sanskrit;
const loadSanskrit = () => {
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
const shlokaFor = async (lang, row) => {
  if (lang === "english") return (await loadSanskrit())[`${row.chapter}.${row.verseNo[0]}`] || "";
  return tidy(row.text);
};

const CHAPTER_NAME = { odia: "nameOdia", telugu: "nameTelugu", english: "name" };
export const chapterTitle = (lang, chapter) => chaptersData.chapters[chapter - 1]?.[CHAPTER_NAME[lang] ?? "name"] ?? "";

export const verseRef = (lang, chapter, verseNo) => {
  const t = LANGS[lang];
  return `${t.chapter} ${formatVerseNo(chapter, lang)} · ${t.verse} ${formatVerseNo(verseNo, lang)}`;
};

export const verseLink = (lang, chapter, verseNo) => SITE_ORIGIN + buildPath({ lang, chapter, verse: [].concat(verseNo)[0] });

// row: { chapter, verseNo: [n, …], meaning, text (the verse, lines split by \n) }.
// today: draw it as the verse of the day (with the date). style: "v1" Meaning card or "v2" Shloka
// card; leave it out to use SHARE_PICTURE (src/constants/site.js).
const pictures = new Map();
export const versePicture = (lang, row, { today = false, style = SHARE_PICTURE } = {}) => {
  const key = `${lang}-${row.chapter}-${row.verseNo[0]}-${today}-${style}`;
  if (!pictures.has(key)) {
    const t = LANGS[lang];
    const shloka = style === "v2" ? shlokaFor(lang, row).catch(() => "") : Promise.resolve("");
    const canvas = shloka.then((text) => drawVerseCard({
      lang,
      row,
      heading: today ? t.today : chapterTitle(lang, row.chapter),
      withDate: today,
      labels: { title: t.title, chapter: t.chapter, verse: t.verse },
      verseNoText: { chapter: formatVerseNo(row.chapter, lang), verse: formatVerseNo(row.verseNo, lang) },
      site: verseLink(lang, row.chapter, row.verseNo).replace(/^https?:\/\//, ""),
      shloka: text,
      shlokaFont: SHLOKA_FONT[lang],
    }));
    const file = canvas.then((c) => canvasToFile(c, `gita-${row.chapter}-${row.verseNo[0]}.png`));
    pictures.set(key, { canvas, file });
    // keep only the last few
    if (pictures.size > 6) pictures.delete(pictures.keys().next().value);
  }
  return pictures.get(key);
};

const download = (file) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};

// Phones: the share menu gets the picture with the link as its caption. Computers that can't
// share pictures: the picture is saved and the link copied. Returns false if it couldn't make
// the picture, so the caller can share the plain link instead.
export async function shareVersePicture(lang, row, opts) {
  const t = LANGS[lang];
  const link = verseLink(lang, row.chapter, row.verseNo);
  const caption = `${t.title} – ${verseRef(lang, row.chapter, row.verseNo)}\n${link}`;
  let file;
  try {
    file = await versePicture(lang, row, opts).file;
  } catch {
    return false;
  }
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: caption });
    } catch (err) {
      if (err?.name !== "AbortError") return false; // e.g. took too long after the tap: share the link instead
    }
    return true;
  }
  download(file);
  try {
    await navigator.clipboard.writeText(caption);
    toast.success(t.pictureAndLink, { id: "share" });
  } catch {
    toast.success(t.pictureSaved, { id: "share" });
  }
  return true;
}

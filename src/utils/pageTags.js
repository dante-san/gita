// The title, description and main address of each page. The built pages (scripts/prerender.mjs) and the
// app use the same rules, so a verse keeps its own title and link when the reader moves to it.
import { LANGS } from "../constants/i18n.js";
import { SITE_ORIGIN, BASE_PATH } from "../constants/site.js";
import { formatVerseNo } from "./utils.js";

export const LANG_NAME = { odia: "Odia", telugu: "Telugu", english: "English" };

// verseNo: [47], or [16, 17, 18] for combined verses
export const verseTitle = (lang, chapter, verseNo) => {
  const ref = verseNo.length > 1 ? `${chapter}.${verseNo[0]}-${verseNo.at(-1)}` : `${chapter}.${verseNo[0]}`;
  if (lang === "english") return `Bhagavad Gita ${ref} – Meaning and Commentary`;
  return `${LANGS[lang].title} ${formatVerseNo(chapter, lang)}.${formatVerseNo(verseNo, lang)} | Bhagavad Gita ${ref} in ${LANG_NAME[lang]}`;
};

export const homeTitle = (lang) =>
  lang === "english" ? "Bhagavad Gita – Read, Listen and Ask" : `${LANGS[lang].title} – Bhagavad Gita in ${LANG_NAME[lang]}`;

export const verseUrl = (lang, chapter, verse) => `${SITE_ORIGIN}${BASE_PATH}${lang}/${chapter}/${verse}/`;

export const shorten = (text, max = 160) => {
  const s = String(text ?? "").replace(/\s+/g, " ").trim();
  return s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
};

// In the app: put the verse's own tags on the page
export const showVerseTags = (lang, entry) => {
  const first = entry.verse_no[0]; // combined verses share one main address
  document.title = verseTitle(lang, entry.chapter, entry.verse_no);
  document.querySelector('meta[name="description"]')?.setAttribute("content", shorten(entry.translation));
  const link = (selector, make, href) => {
    let el = document.head.querySelector(selector);
    if (!el) {
      el = Object.assign(document.createElement("link"), make);
      document.head.append(el);
    }
    el.href = href;
  };
  link('link[rel="canonical"]', { rel: "canonical" }, verseUrl(lang, entry.chapter, first));
  for (const [l, { code }] of Object.entries(LANGS))
    link(`link[hreflang="${code}"]`, { rel: "alternate", hreflang: code }, verseUrl(l, entry.chapter, first));
};

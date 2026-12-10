import { LANGS, DEFAULT_LANG } from "../constants/i18n";
import { TOTAL_CHAPTERS, verseCount } from "../constants/gitaData";

const LANG_KEY = "gita-lang";

export const savedLang = () => {
  try {
    const lang = localStorage.getItem(LANG_KEY);
    return LANGS[lang] ? lang : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
};

export const saveLang = (lang) => {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // private mode etc. – not important
  }
};

// "#/odia/2/47" -> { lang: "odia", chapter: 2, verse: 47 }
export const parseHash = (hash) => {
  const [lang, ch, v] = hash.replace(/^#\/?/, "").split("/");
  const chapter = Number(ch);
  const verse = Number(v);
  const validChapter = Number.isInteger(chapter) && chapter >= 1 && chapter <= TOTAL_CHAPTERS;
  const validVerse = validChapter && Number.isInteger(verse) && verse >= 1 && verse <= verseCount(chapter);
  return {
    lang: LANGS[lang] ? lang : savedLang(),
    chapter: validVerse ? chapter : null,
    verse: validVerse ? verse : null,
  };
};

export const buildHash = ({ lang, chapter, verse }) =>
  chapter && verse ? `#/${lang}/${chapter}/${verse}` : `#/${lang}`;

export const navigate = (route) => {
  const hash = buildHash(route);
  if (window.location.hash !== hash) window.location.hash = hash;
};

// Next/previous verse, skipping over combined verses (e.g. 1.16–18) and
// crossing chapter edges. Returns null at the very start/end of the Gita.
export const nextPosition = (chapter, verseNo) => {
  const last = verseNo[verseNo.length - 1];
  if (last < verseCount(chapter)) return { chapter, verse: last + 1 };
  if (chapter < TOTAL_CHAPTERS) return { chapter: chapter + 1, verse: 1 };
  return null;
};

export const prevPosition = (chapter, verseNo) => {
  const first = verseNo[0];
  if (first > 1) return { chapter, verse: first - 1 };
  if (chapter > 1) return { chapter: chapter - 1, verse: verseCount(chapter - 1) };
  return null;
};

// Last verse read, so a returning visitor picks up where they left off.
const POS_KEY = "gita-last";

export const savedPosition = () => {
  try {
    const [chapter, verse] = (localStorage.getItem(POS_KEY) || "").split(".").map(Number);
    if (chapter >= 1 && chapter <= TOTAL_CHAPTERS && verse >= 1 && verse <= verseCount(chapter)) {
      return { chapter, verse };
    }
  } catch {
    // ignore
  }
  return { chapter: 1, verse: 1 };
};

export const savePosition = (chapter, verse) => {
  try {
    localStorage.setItem(POS_KEY, `${chapter}.${verse}`);
  } catch {
    // ignore
  }
};

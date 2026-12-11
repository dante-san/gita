import { LANGS, DEFAULT_LANG } from "../constants/i18n";
import { TOTAL_CHAPTERS, verseCount } from "../constants/gitaData";

const LANG_KEY = "gita-lang";

// First visit: guess from the phone's or browser's language, so nobody lands on a script
// they cannot read. Indian English (en-IN) keeps the default, since most phones in India
// are set to it whatever the reader's own language is.
const browserLang = () => {
  const list = typeof navigator === "undefined" ? [] : navigator.languages || [navigator.language];
  for (const tag of list) {
    const code = String(tag).toLowerCase();
    if (code.startsWith("or")) return "odia";
    if (code.startsWith("te")) return "telugu";
    if (code === "en-in") return DEFAULT_LANG;
    if (code.startsWith("en") || code.startsWith("hi")) return "english";
  }
  return DEFAULT_LANG;
};

export const savedLang = () => {
  try {
    const lang = localStorage.getItem(LANG_KEY);
    return LANGS[lang] ? lang : browserLang();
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

// A first-time visitor starts on 2.47, the best known verse, rather than 1.1
// ("Dhritarashtra said..."), which tells a new reader nothing.
export const FIRST_VERSE = { chapter: 2, verse: 47 };

const readFirstVisit = () => {
  try {
    return !localStorage.getItem(POS_KEY);
  } catch {
    return false;
  }
};
// Checked once, before anything is saved
export const firstVisit = readFirstVisit();

export const savedPosition = () => {
  try {
    const [chapter, verse] = (localStorage.getItem(POS_KEY) || "").split(".").map(Number);
    if (chapter >= 1 && chapter <= TOTAL_CHAPTERS && verse >= 1 && verse <= verseCount(chapter)) {
      return { chapter, verse };
    }
  } catch {
    // ignore
  }
  return FIRST_VERSE;
};

export const savePosition = (chapter, verse) => {
  try {
    localStorage.setItem(POS_KEY, `${chapter}.${verse}`);
  } catch {
    // ignore
  }
};

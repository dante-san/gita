// Things kept on this phone or computer only (no sign-in): saved verses, and the day the
// "verse of the day" was last opened.
import { useSyncExternalStore } from "react";

const SAVED_KEY = "gita-saved";
const TODAY_KEY = "gita-today-seen";
const EVENT = "gita:library";

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // private mode or full storage: not important
  }
  window.dispatchEvent(new Event(EVENT));
};

const subscribe = (cb) => {
  const onStorage = (e) => (e.key === SAVED_KEY || e.key === TODAY_KEY) && cb();
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage); // other tabs
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
};

// --- Saved verses: newest first, as "chapter.verse" (first number of a combined verse) ----------
const NONE = [];
let savedCache = NONE;
let savedRaw = null;
const getSaved = () => {
  let raw = null;
  try {
    raw = localStorage.getItem(SAVED_KEY);
  } catch {
    // ignore
  }
  if (raw !== savedRaw) {
    savedRaw = raw;
    savedCache = read(SAVED_KEY, []).filter((id) => /^\d+\.\d+$/.test(id));
  }
  return savedCache;
};

export const verseKey = (chapter, verseNo) => `${chapter}.${Array.isArray(verseNo) ? verseNo[0] : verseNo}`;

export const useSaved = () => useSyncExternalStore(subscribe, getSaved, () => NONE);

export const toggleSaved = (id) => {
  const list = getSaved();
  write(SAVED_KEY, list.includes(id) ? list.filter((x) => x !== id) : [id, ...list]);
};

// --- Verse of the day: has today's been opened yet? ------------------------------------------------
export const todayStamp = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
const getTodaySeen = () => {
  try {
    return localStorage.getItem(TODAY_KEY) === JSON.stringify(todayStamp());
  } catch {
    return true;
  }
};
export const useTodaySeen = () => useSyncExternalStore(subscribe, getTodaySeen, () => true);
export const markTodaySeen = () => write(TODAY_KEY, todayStamp());

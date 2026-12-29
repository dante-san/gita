// Reading without internet: a service worker (public/sw.js) keeps the app and every verse
// already opened. "Keep the whole Gita" also stores all chapters of one language, and the code and
// fonts for read mode, search and sharing.
import { useSyncExternalStore } from "react";
import { appFile } from "./newVersion";

// These names must match public/sw.js
const APP_CACHE = "gita-app-v1";
const PAGE_CACHE = "gita-pages-v1";
const DATA_CACHE = "gita-data-v1";

let installEvent = null;
const listeners = new Set();
const notify = () => listeners.forEach((cb) => cb());

export function startOffline() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  // the browser offers "add to home screen" through this event; keep it for our button
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installEvent = null;
    notify();
  });
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => {});
    setTimeout(refreshKept, 4000); // once the page has settled
  });
}

export const offlineSupported = () => import.meta.env.PROD && "serviceWorker" in navigator && "caches" in window;

const subscribe = (cb) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
export const useCanInstall = () => useSyncExternalStore(subscribe, () => Boolean(installEvent), () => false);
export async function install() {
  if (!installEvent) return;
  installEvent.prompt();
  await installEvent.userChoice.catch(() => {});
  installEvent = null;
  notify();
}

const KEPT_KEY = "gita-offline";
export const keptLangs = () => {
  try {
    return JSON.parse(localStorage.getItem(KEPT_KEY)) || [];
  } catch {
    return [];
  }
};

const BASE = import.meta.env.BASE_URL;
const KEPT_APP_KEY = "gita-offline-app"; // the version of the app that was stored

const get = async (url, cache = "no-cache") => {
  const res = await fetch(url, { cache });
  if (!res.ok) throw new Error(`offline ${res.status}`);
  return res;
};

// The app's own files (read mode, search, sharing) and the languages' fonts, as listed in
// offline.json by scripts/offline-files.mjs. Their names change with their content, so a file
// that is already stored is never fetched again.
async function keepApp(langs, onFile) {
  const { app, code, fonts } = await (await get(`${BASE}offline.json`)).json();
  const cache = await caches.open(APP_CACHE);
  const files = [...new Set([...code, ...langs.flatMap((l) => fonts[l] ?? [])])];
  let done = 0;
  for (const url of files) {
    if (!(await cache.match(url))) await cache.put(url, await get(url, "default"));
    onFile?.(++done, files.length);
  }
  if (localStorage.getItem(KEPT_APP_KEY) === app) return;
  // Pages stored earlier belong to an older version, whose files may not all be here.
  // The start page of this version opens any verse, so keep only that.
  const start = await get(BASE);
  const pages = await caches.open(PAGE_CACHE);
  for (const page of await pages.keys()) await pages.delete(page);
  await pages.put(BASE, start);
  localStorage.setItem(KEPT_APP_KEY, app);
}

// After a new version is published, store its files too for readers who keep the Gita on their phone
const refreshKept = () => {
  const langs = keptLangs();
  if (langs.length && localStorage.getItem(KEPT_APP_KEY) !== appFile()) keepApp(langs).catch(() => {});
};

// Store every chapter of one language (and its search list), and the app itself, for reading
// without internet
export async function keepWholeGita(lang, onProgress) {
  const cache = await caches.open(DATA_CACHE);
  const base = `${BASE}data/${lang}/`;
  const urls = [...Array.from({ length: 18 }, (_, i) => `${base}${i + 1}.json`), `${base}index.json`];
  // English share pictures and read mode show the shloka in Devanagari from here
  if (lang === "english") urls.push(`${BASE}data/sanskrit.json`);
  let done = 0;
  for (const url of urls) {
    await cache.put(url, await get(url));
    onProgress?.((++done / urls.length) * 0.6);
  }
  await keepApp([...new Set([...keptLangs(), lang])], (n, of) => onProgress?.(0.6 + (n / of) * 0.4));
  try {
    localStorage.setItem(KEPT_KEY, JSON.stringify([...new Set([...keptLangs(), lang])]));
  } catch {
    // ignore
  }
}

// Reading without internet: a service worker (public/sw.js) keeps the app and every verse
// already opened. "Keep the whole Gita" also stores all chapters of one language at once.
import { useSyncExternalStore } from "react";

export const DATA_CACHE = "gita-data-v1"; // must match public/sw.js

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

// Store every chapter of one language (and its search list) for reading without internet
export async function keepWholeGita(lang, onProgress) {
  const cache = await caches.open(DATA_CACHE);
  const base = `${import.meta.env.BASE_URL}data/${lang}/`;
  const urls = [...Array.from({ length: 18 }, (_, i) => `${base}${i + 1}.json`), `${base}index.json`];
  // English share pictures show the shloka in Devanagari from here
  if (lang === "english") urls.push(`${import.meta.env.BASE_URL}data/sanskrit.json`);
  let done = 0;
  for (const url of urls) {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error(`offline ${res.status}`);
    await cache.put(url, res);
    onProgress?.(++done / urls.length);
  }
  try {
    localStorage.setItem(KEPT_KEY, JSON.stringify([...new Set([...keptLangs(), lang])]));
  } catch {
    // ignore
  }
}

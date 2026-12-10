// Downloads the Odia and Telugu verse data once and saves it into public/data,
// so the site reads it from its own origin (no CORS, no third-party API at runtime).
//
// Source: https://github.com/naveennamani/gita-api-vercel (MIT)
// Text and commentary originally from https://www.holy-bhagavad-gita.org (Swami Mukundananda)
//
// Usage: npm run data
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "data");
const BASE = "https://raw.githubusercontent.com/naveennamani/gita-api-vercel/main";
const LANGS = { odia: "verses_odia_json", telugu: "verses_telugu_json" };
const VERSE_COUNTS = [47, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 35, 27, 20, 24, 28, 78];

const toArray = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

function normalise(raw, chapter) {
  const seen = new Set();
  const verses = [];
  for (const entry of Object.values(raw)) {
    const nums = toArray(entry.verse_no).map(Number);
    const key = nums.join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    verses.push({
      verse_no: nums,
      verse: toArray(entry.verse).map((s) => s.trim()),
      synonyms: (entry.synonyms || "").trim(),
      translation: (entry.translation || "").trim(),
      purport: toArray(entry.purport).map((s) => s.trim()).filter(Boolean),
      // The source site moved its audio from /public/audio/ to /media/audios/
      audio_link: (entry.audio_link || "").replace("/public/audio/", "/media/audios/"),
    });
  }
  verses.sort((a, b) => a.verse_no[0] - b.verse_no[0]);

  const covered = new Set(verses.flatMap((v) => v.verse_no));
  const missing = [];
  for (let v = 1; v <= VERSE_COUNTS[chapter - 1]; v++) if (!covered.has(v)) missing.push(v);
  if (missing.length) throw new Error(`chapter ${chapter} missing verses: ${missing.join(", ")}`);

  const first = Object.values(raw)[0];
  return { chapter, chapter_name: first.chapter_name, verses };
}

for (const [lang, folder] of Object.entries(LANGS)) {
  await mkdir(join(OUT, lang), { recursive: true });
  for (let ch = 1; ch <= 18; ch++) {
    const raw = await getJson(`${BASE}/${folder}/${ch}.json`);
    const data = normalise(raw, ch);
    await writeFile(join(OUT, lang, `${ch}.json`), JSON.stringify(data), "utf8");
    console.log(`${lang} ${ch}: ${data.verses.length} entries`);
  }
}

const license = await (await fetch(`${BASE}/LICENSE`)).text();
await writeFile(
  join(OUT, "LICENSE-data.txt"),
  `Verse data copied from https://github.com/naveennamani/gita-api-vercel\n` +
    `Text and commentary: Swami Mukundananda, https://www.holy-bhagavad-gita.org\n\n${license}`,
  "utf8",
);
console.log("done");

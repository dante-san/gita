// Downloads the verse data once and saves it into public/data,
// so the site reads it from its own origin (no CORS, no third-party API at runtime).
//
// Odia and Telugu: https://github.com/naveennamani/gita-api-vercel (MIT)
//   Text and commentary originally from https://www.holy-bhagavad-gita.org (Swami Mukundananda)
// English: https://github.com/gita/gita (public domain / Unlicense)
//   Translation and commentary by Swami Sivananda, word meanings from the same data set.
//   English has no verse text of its own: it plays the same Sanskrit recitation as Odia.
//
// Usage: npm run data                 (all languages)
//        npm run data -- english      (only some: odia, telugu, english)
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "data");
const BASE = "https://raw.githubusercontent.com/naveennamani/gita-api-vercel/main";
const GITA_BASE = "https://raw.githubusercontent.com/gita/gita/main/data";
const LANGS = { odia: "verses_odia_json", telugu: "verses_telugu_json" };
const VERSE_COUNTS = [47, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 35, 27, 20, 24, 28, 78];

const wanted = process.argv.slice(2);
const want = (lang) => wanted.length === 0 || wanted.includes(lang);

const toArray = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

const checkComplete = (verses, chapter) => {
  const covered = new Set(verses.flatMap((v) => v.verse_no));
  const missing = [];
  for (let v = 1; v <= VERSE_COUNTS[chapter - 1]; v++) if (!covered.has(v)) missing.push(v);
  if (missing.length) throw new Error(`chapter ${chapter} missing verses: ${missing.join(", ")}`);
};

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
  checkComplete(verses, chapter);

  const first = Object.values(raw)[0];
  return { chapter, chapter_name: first.chapter_name, verses };
}

for (const [lang, folder] of Object.entries(LANGS)) {
  if (!want(lang)) continue;
  await mkdir(join(OUT, lang), { recursive: true });
  for (let ch = 1; ch <= 18; ch++) {
    const raw = await getJson(`${BASE}/${folder}/${ch}.json`);
    const data = normalise(raw, ch);
    await writeFile(join(OUT, lang, `${ch}.json`), JSON.stringify(data), "utf8");
    console.log(`${lang} ${ch}: ${data.verses.length} entries`);
  }
}

// ---------- English ----------

// The English commentary in the source lost every "qu" (equal -> "eal", quickly -> "ickly")
// and has "?" where commas belong. These helpers put them back.
const EXTRA_QU_WORDS = `quite quickly quick quicker question questions questioned questioning quality qualities qualified
qualify quantity quantities quarter quarters quarrel quarrels quench quenched queen quest quiet quietly quietude
quiescent quiescence quit quits quote quoted quotes quotation equal equally equals equality equanimity equanimous
equipoise equipped equivalent equal-minded unequal unequalled conquer conquered conquers conquering conqueror
conquest require required requires requirement requirements acquire acquired acquires acquiring acquisition
tranquil tranquillity tranquility unique frequent frequently adequate adequately liquid liquids request requests
inquire inquiry inquirer enquire enquiry enquirer subsequent subsequently consequence consequences consequently
sequence eloquent eloquence technique techniques banquet banquets squander exquisite antique obsequies
relinquish relinquished relinquishes relinquishing relinquishment vanquish vanquished delinquent mosque quail
quake quantum qualm squeeze squirrel conquerable unconquerable unquestionable unquestioned quicken quickened
quickens frequency equator acquaintance acquainted equanimously inequality quarrelsome quiver quivers quivering
quoting equation equated equate quench quenching unquenchable equilibrium iniquity iniquities ubiquitous`;

// Short leftovers that happen to look like real words, so the general check below misses them
const BROKEN = { ite: "quite", Ite: "Quite", ality: "quality", alities: "qualities", ietly: "quietly" };
const quWords = new Set(EXTRA_QU_WORDS.split(/\s+/).filter(Boolean));
const knownWords = new Set();

const learnWords = (text) => {
  for (const w of text.toLowerCase().match(/[a-z]+/g) || []) {
    knownWords.add(w);
    if (w.includes("qu")) quWords.add(w);
  }
};

const restoreQu = (text) =>
  text.replace(/[A-Za-z]+/g, (word) => {
    if (BROKEN[word]) return BROKEN[word];
    const lower = word.toLowerCase();
    if (knownWords.has(lower) || quWords.has(lower)) return word;
    for (let i = 0; i <= lower.length; i++) {
      const tryWord = lower.slice(0, i) + "qu" + lower.slice(i);
      if (quWords.has(tryWord)) {
        const fixed = word.slice(0, i) + "qu" + word.slice(i);
        return i === 0 && /[A-Z]/.test(word[0]) ? "Qu" + word : fixed;
      }
    }
    return word;
  });

const QUESTION_START = /^(what|why|how|who|whom|whose|where|which|is|are|can|does|did|will|should|shall)\b/i;

// "?" was a comma, unless the sentence really is a question
const restoreCommas = (text) => {
  let out = "";
  let sentenceStart = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "?") {
      const sentence = out.slice(sentenceStart).trim();
      const atEnd = text.slice(i + 1).trim() === "";
      if (QUESTION_START.test(sentence) && (atEnd || /^\s+[A-Z"“]/.test(text.slice(i + 1)))) {
        out += "?";
        sentenceStart = out.length;
      } else {
        out += ",";
      }
      continue;
    }
    out += ch;
    if (ch === "." || ch === "!") sentenceStart = out.length;
  }
  return out;
};

// Turns the raw Sivananda commentary into short, readable paragraphs.
const cleanCommentary = (raw) => {
  const at = raw.search(/Commentary/);
  if (at < 0) return [];
  let text = raw
    .slice(at + "Commentary".length)
    .replace(/^[\s:—–-]+/, "")
    .replace(/\s+/g, " ")
    .trim();
  text = restoreQu(restoreCommas(text));
  // Missing space after a full stop: "Kurukshetra.Sanjaya" -> "Kurukshetra. Sanjaya"
  text = text.replace(/([a-z\)])\.([A-Z])/g, "$1. $2").replace(/,(?=\S)/g, ", ");
  text = text.replace(/\s+,/g, ",").replace(/,\s*,/g, ",");
  if (!text) return [];

  // Group sentences into paragraphs of about 450 characters
  const sentences = text.match(/[^.!?]+[.!?]+["”)]*\s*|[^.!?]+$/g) || [text];
  const paragraphs = [];
  let current = "";
  for (const s of sentences) {
    current += s;
    if (current.length > 450) {
      paragraphs.push(current.trim());
      current = "";
    }
  }
  if (current.trim()) paragraphs.push(current.trim());
  return paragraphs;
};

if (want("english")) {
  console.log("english: downloading gita/gita data (about 30 MB)...");
  const [verses, translations, commentaries, chapters] = await Promise.all(
    ["verse", "translation", "commentary", "chapters"].map((name) => getJson(`${GITA_BASE}/${name}.json`)),
  );

  const english = translations.filter((t) => t.lang === "english");
  for (const t of english) learnWords(t.description);
  for (const v of verses) learnWords(v.word_meanings || "");

  const translationOf = new Map(english.filter((t) => t.authorName === "Swami Sivananda").map((t) => [t.verse_id, t.description]));
  const commentaryOf = new Map(
    commentaries.filter((c) => c.lang === "english" && c.authorName === "Swami Sivananda").map((c) => [c.verse_id, c.description]),
  );

  await mkdir(join(OUT, "english"), { recursive: true });
  for (let ch = 1; ch <= 18; ch++) {
    // Same recitation as Odia; Odia groups some verses (1.16-18), so look the verse up inside its group.
    const odia = JSON.parse(await readFile(join(OUT, "odia", `${ch}.json`), "utf8"));
    const audioFor = (n) => odia.verses.find((v) => v.verse_no.includes(n))?.audio_link || "";

    const chapterInfo = chapters.find((c) => c.chapter_number === ch);
    const list = verses
      .filter((v) => v.chapter_number === ch)
      .sort((a, b) => a.verse_number - b.verse_number)
      .map((v) => ({
        verse_no: [v.verse_number],
        verse: [],
        synonyms: (v.word_meanings || "").trim(),
        translation: (translationOf.get(v.id) || "").trim(),
        purport: cleanCommentary(commentaryOf.get(v.id) || ""),
        audio_link: audioFor(v.verse_number),
      }));
    checkComplete(list, ch);
    const missingText = list.filter((v) => !v.translation).map((v) => v.verse_no[0]);
    if (missingText.length) throw new Error(`english ${ch}: no translation for ${missingText.join(", ")}`);

    const data = { chapter: ch, chapter_name: `${ch}. ${chapterInfo.name_meaning}`, verses: list };
    await writeFile(join(OUT, "english", `${ch}.json`), JSON.stringify(data), "utf8");
    console.log(`english ${ch}: ${list.length} entries`);
  }
}

const license = await (await fetch(`${BASE}/LICENSE`)).text();
await writeFile(
  join(OUT, "LICENSE-data.txt"),
  `Odia and Telugu verse data copied from https://github.com/naveennamani/gita-api-vercel\n` +
    `Text and commentary: Swami Mukundananda, https://www.holy-bhagavad-gita.org\n\n${license}\n\n` +
    `----\n\nEnglish data from https://github.com/gita/gita (released into the public domain, Unlicense).\n` +
    `English translation and commentary: Swami Sivananda. Word meanings from the same data set.\n`,
  "utf8",
);
console.log("done");

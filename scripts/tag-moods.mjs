// One-time: gives every verse a mood (see src/constants/moods.js) by asking Gemini to read
// each chapter's English meanings. Writes src/constants/moodTags.js, which you can then edit by hand.
// Needs VITE_GEMINI_API_KEY in .env.local. The key is only used here, on your own computer.
//
// Usage: node scripts/tag-moods.mjs            (all chapters)
//        node scripts/tag-moods.mjs 11 12       (only some chapters; others keep their tags)
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { MOODS } from "../src/constants/moods.js";
import { MOOD_TAGS } from "../src/constants/moodTags.js";

const ROOT = join(import.meta.dirname, "..");
const env = await readFile(join(ROOT, ".env.local"), "utf8").catch(() => "");
const KEY = env.match(/^VITE_GEMINI_API_KEY=(.+)$/m)?.[1]?.trim();
const MODEL = env.match(/^VITE_GEMINI_MODEL=(.+)$/m)?.[1]?.trim() || "gemini-flash-lite-latest";
if (!KEY) throw new Error("Put VITE_GEMINI_API_KEY in .env.local first");

const MOOD_HELP = {
  dusk: "Arjuna's grief, despair, confusion, sorrow, fear of sin",
  battle: "the battlefield, armies, warriors, conches, weapons, fighting",
  dawn: "teaching and knowledge: the self, action, duty, the gunas, wisdom",
  calm: "meditation, yoga practice, a steady mind, self-control, peace",
  devotion: "devotion and love for God, surrender, worship, the devotee dear to God",
  glory: "God's divine glories and powers, what God is the best of, majesty",
  cosmic: "the cosmic form, creation and dissolution, time, the eternal, the universe",
  saffron: "letting go, renunciation, giving up attachment and its fruits",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Gemini is sometimes busy (503) or rate-limited (429): wait and try again
async function askWithRetry(prompt, c) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
      }),
    });
    if (res.ok) return res.json();
    if ((res.status === 503 || res.status === 429 || res.status >= 500) && attempt < 8) {
      console.log(`Chapter ${c}: busy (${res.status}), trying again...`);
      await sleep(5000 * attempt);
      continue;
    }
    throw new Error(`Chapter ${c}: ${res.status} ${await res.text()}`);
  }
}

async function save() {
  const keys = Object.keys(tags).sort((a, b) => {
    const [ac, av] = a.split(".").map(Number);
    const [bc, bv] = b.split(".").map(Number);
    return ac - bc || av - bv;
  });
  const lines = [];
  let chapter = 0;
  for (const k of keys) {
    const c = Number(k.split(".")[0]);
    if (c !== chapter) {
      lines.push(`  // Chapter ${c}`);
      chapter = c;
    }
    lines.push(`  "${k}": "${tags[k]}",`);
  }
  await writeFile(
    join(ROOT, "src", "constants", "moodTags.js"),
    `// Mood of each verse ("chapter.verse": mood). Made by scripts/tag-moods.mjs; edit freely.
  // Moods and their colours are in moods.js. A verse missing here takes its chapter's mood.
  export const MOOD_TAGS = {
  ${lines.join("\n")}
  };
  `,
  );
}

const wanted = process.argv.slice(2).map(Number);
const tags = { ...MOOD_TAGS };

for (let c = 1; c <= 18; c++) {
  if (wanted.length && !wanted.includes(c)) continue;
  const data = JSON.parse(await readFile(join(ROOT, "public", "data", "english", `${c}.json`), "utf8"));
  const list = data.verses.map((v) => `${v.verse_no[0]}: ${v.translation.slice(0, 300)}`).join("\n");
  const prompt = `You tag verses of the Bhagavad Gita, chapter ${c}, with the mood their picture should have.
Moods:
${Object.entries(MOOD_HELP)
  .map(([id, help]) => `- ${id}: ${help}`)
  .join("\n")}
Pick the single best mood for each verse from its meaning. Neighbouring verses on the same theme should share a mood.
Answer only with JSON: {"<verse number>": "<mood>", ...} for every verse below.

${list}`;

  const body = await askWithRetry(prompt, c);
  const answer = JSON.parse(body.candidates[0].content.parts[0].text);
  let n = 0;
  for (const [verse, mood] of Object.entries(answer)) {
    if (MOODS[mood]) {
      tags[`${c}.${Number(verse)}`] = mood;
      n++;
    }
  }
  console.log(`Chapter ${c}: ${n}/${data.verses.length} tagged`);
  await save();
}

console.log(`Saved ${Object.keys(tags).length} tags.`);

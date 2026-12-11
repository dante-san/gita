// Builds a small search list per language: public/data/<lang>/index.json
// [[chapter, [verse numbers], meaning, word meanings, verse text (lines split by \n)], ...]
// Read by the search box, "verse of the day" and the share pictures. Runs before every build
// (see package.json).
// Also builds public/data/sanskrit.json: { "2.47": "<verse in Devanagari, lines split by \n>" },
// made from the Telugu text (both scripts follow the same letter order), for English share
// pictures (the English data has no verse text).
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const LANGS = ["odia", "telugu", "english"];

// The verse's lines, one per line, with single spaces
const verseText = (verse) =>
  (verse || [])
    .join("\n")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();

// Telugu letters to Devanagari: the same place in the block below, except Telugu's short e and o
// (Sanskrit has only the long ones)
const SHORT = { 0x0c46: 0x0947, 0x0c4a: 0x094b, 0x0c0e: 0x090f, 0x0c12: 0x0913 };
const toDevanagari = (text) =>
  text
    .replace(/[ఀ-౿]/g, (ch) => {
      const k = ch.codePointAt(0);
      return String.fromCodePoint(SHORT[k] ?? k - 0x300);
    })
    .replace(/[0-9]/g, (d) => String.fromCodePoint(0x0966 + Number(d)))
    .replace(/[*o]/g, "")
    .replace(/[ ]*।[ ]*।[ ]*/g, " ॥") // double danda
    .replace(/॥[ ]*([०-९]+)[ ]*॥/g, "॥$1॥") // ॥४७॥ kept together
    .replace(/[ ]{2,}/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();

const sanskrit = {};
for (let ch = 1; ch <= 18; ch++) {
  const data = JSON.parse(fs.readFileSync(path.join(root, "public/data/telugu", `${ch}.json`), "utf8"));
  for (const v of data.verses) {
    const text = toDevanagari(verseText(v.verse));
    if (text) for (const n of v.verse_no) sanskrit[`${ch}.${n}`] = text;
  }
}
fs.writeFileSync(path.join(root, "public/data/sanskrit.json"), JSON.stringify(sanskrit));
console.log(`sanskrit: ${Object.keys(sanskrit).length} verses`);

for (const lang of LANGS) {
  const rows = [];
  for (let ch = 1; ch <= 18; ch++) {
    const file = path.join(root, "public/data", lang, `${ch}.json`);
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const v of data.verses) {
      rows.push([ch, v.verse_no, (v.translation || "").trim(), (v.synonyms || "").trim(), verseText(v.verse)]);
    }
  }
  const out = path.join(root, "public/data", lang, "index.json");
  fs.writeFileSync(out, JSON.stringify(rows));
  console.log(`${lang}: ${rows.length} verses, ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
}

// Builds a small search list per language: public/data/<lang>/index.json
// [[chapter, [verse numbers], meaning, word meanings, verse text], ...]
// Read by the search box and by "verse of the day". Runs before every build (see package.json).
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const LANGS = ["odia", "telugu", "english"];

for (const lang of LANGS) {
  const rows = [];
  for (let ch = 1; ch <= 18; ch++) {
    const file = path.join(root, "public/data", lang, `${ch}.json`);
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    for (const v of data.verses) {
      rows.push([ch, v.verse_no, (v.translation || "").trim(), (v.synonyms || "").trim(), (v.verse || []).join(" ").replace(/\s+/g, " ").trim()]);
    }
  }
  const out = path.join(root, "public/data", lang, "index.json");
  fs.writeFileSync(out, JSON.stringify(rows));
  console.log(`${lang}: ${rows.length} verses, ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
}

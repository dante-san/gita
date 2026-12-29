// Runs after `vite build`. Writes dist/offline.json: the files "Keep the whole Gita on this phone" stores
// besides the verses, so read mode, search and sharing open without internet and look right.
//   code: every script, style and pattern (not the 3D header: it is big, and the drawn temple takes over)
//   fonts: for each language, the font files holding letters that language uses
//   all: every file of this version, so older ones can be cleared from the phone
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { LANGS } from "../src/constants/i18n.js";
import { BASE_PATH } from "../src/constants/site.js";

const DIST = join(import.meta.dirname, "..", "dist");
// The fonts src/index.css gives each language
const FAMILIES = {
  odia: ["Crimson Pro", "Noto Sans Oriya", "Baloo Bhaina 2"],
  telugu: ["Crimson Pro", "Noto Sans Telugu", "Baloo Tammudu 2"],
  english: ["Crimson Pro", "Literata Variable", "Figtree Variable"],
};

const files = await readdir(join(DIST, "assets"));
const url = (f) => `${BASE_PATH}assets/${f}`;
const code = files.filter((f) => /\.(js|css|svg)$/.test(f) && !f.startsWith("Vrindavan-")).map(url);
if (!files.some((f) => f.startsWith("Vrindavan-"))) throw new Error("The 3D header's file has a new name: update offline-files.mjs");

// Every font file in the styles, with the letters it covers
const faces = [];
for (const f of files.filter((n) => n.endsWith(".css"))) {
  const css = await readFile(join(DIST, "assets", f), "utf8");
  for (const [, face] of css.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
    const file = face.match(/url\(["']?([^"')]+\.woff2)/)?.[1];
    if (!file || file.includes("-vietnamese-")) continue; // only shares a few accent marks with our text
    const family = face.match(/font-family:\s*["']?([^;"']+)/)[1].trim();
    const ranges = (face.match(/unicode-range:([^;]*)/)?.[1] ?? "U+0-10FFFF").split(",").map((r) => {
      const [a, b] = r.trim().slice(2).split("-");
      return [parseInt(a.replace(/\?/g, "0"), 16), parseInt((b ?? a).replace(/\?/g, "F"), 16)];
    });
    faces.push({ file, family, ranges });
  }
}

const fonts = {};
for (const lang of Object.keys(LANGS)) {
  let text = JSON.stringify(LANGS[lang]);
  for (let c = 1; c <= 18; c++) text += await readFile(join(DIST, "data", lang, `${c}.json`), "utf8");
  const letters = [...new Set(text)].map((ch) => ch.codePointAt(0)).filter((n) => n > 32);
  const used = faces.filter(
    ({ family, ranges }) =>
      FAMILIES[lang].includes(family) && letters.some((n) => ranges.some(([a, b]) => n >= a && n <= b)),
  );
  if (new Set(used.map((f) => f.family)).size !== FAMILIES[lang].length) throw new Error(`A ${lang} font is missing from the styles`);
  fonts[lang] = [...new Set(used.map((f) => f.file))];
  // English shows the shloka in Devanagari (src/utils/sanskrit.js)
  if (lang === "english") fonts[lang].push(...files.filter((f) => /^tiro-.*\.woff2$/.test(f)).map(url));
}

const app = (await readFile(join(DIST, "index.html"), "utf8")).match(/<script type="module"[^>]*src="([^"]+)"/)[1];
await writeFile(join(DIST, "offline.json"), JSON.stringify({ app, code, fonts, all: files.map(url) }));
console.log(`offline.json: ${code.length} app files; fonts: ${Object.entries(fonts).map(([l, f]) => `${l} ${f.length}`).join(", ")}`);

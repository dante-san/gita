// Makes the preview picture shown when a verse link is shared (WhatsApp, Facebook, X...):
// dist/og/<lang>/<chapter>-<verse>.jpg, 1200×630, in the verse's mood colours.
// A real browser draws them, so Odia and Telugu letters join up correctly.
// Run after `npm run build`:  npm run cards     (all)   |   npm run cards -- english   (one language)
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { LANGS } from "../src/constants/i18n.js";
import { chaptersData, TOTAL_CHAPTERS } from "../src/constants/gitaData.js";
import { formatVerseNo } from "../src/utils/utils.js";
import { MOODS, moodOf } from "../src/constants/moods.js";
import { SITE_URL } from "../src/constants/site.js";

const DIST = join(import.meta.dirname, "..", "dist");
const wanted = process.argv.slice(2);
const langs = Object.keys(LANGS).filter((l) => !wanted.length || wanted.includes(l));

const PAGE = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@600;700&family=Literata:wght@500&family=Noto+Sans+Oriya:wght@500;700&family=Noto+Sans+Telugu:wght@500;700&family=Baloo+Bhaina+2:wght@700&family=Baloo+Tammudu+2:wght@700&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;font-family:"Literata","Noto Sans Oriya","Noto Sans Telugu",serif}
.card{position:relative;width:1200px;height:630px;display:flex;background:linear-gradient(160deg,var(--s1),var(--s2) 55%,var(--s3))}
.sun{position:absolute;left:-120px;top:-140px;width:520px;height:520px;border-radius:50%;
 background:radial-gradient(circle,var(--sun1) 0%,var(--sun2) 32%,transparent 70%)}
.stars{position:absolute;inset:0;opacity:var(--stars);background-image:
 radial-gradient(2px 2px at 12% 20%,#fff,transparent),radial-gradient(2px 2px at 30% 75%,#fff,transparent),
 radial-gradient(3px 3px at 46% 14%,#fef9c3,transparent),radial-gradient(2px 2px at 60% 85%,#fff,transparent),
 radial-gradient(3px 3px at 74% 10%,#fff,transparent),radial-gradient(2px 2px at 88% 30%,#e0e7ff,transparent),
 radial-gradient(2px 2px at 95% 80%,#fff,transparent),radial-gradient(2px 2px at 20% 50%,#fff,transparent)}
.temple{position:absolute;left:40px;bottom:0;width:250px;height:330px}
.panel{position:absolute;right:48px;top:48px;bottom:48px;left:320px;border-radius:28px;padding:40px 48px;
 background:rgba(255,253,248,.93);box-shadow:0 20px 60px -20px rgba(60,20,10,.45);display:flex;flex-direction:column}
.toran{position:absolute;left:0;right:0;top:0;height:14px;border-radius:28px 28px 0 0;
 background:linear-gradient(90deg,#b3261e,#d9480f,#b3261e) top/100% 4px no-repeat,
 conic-gradient(from 135deg at 50% 0,var(--accent) 90deg,transparent 0) 0 4px/20px 10px repeat-x}
.site{font:700 26px "Baloo Bhaina 2","Baloo Tammudu 2","Crimson Pro",serif;color:var(--accent)}
.ref{font:700 46px "Crimson Pro","Noto Sans Oriya","Noto Sans Telugu",serif;color:#9f1239;margin-top:4px}
.chapter{font:600 24px "Crimson Pro","Noto Sans Oriya","Noto Sans Telugu",serif;color:#92400e;margin-top:2px}
.text{flex:1 1 0;min-height:0;overflow:hidden;display:flex;align-items:center;margin-top:18px;color:#3b0d0d;font-weight:500;line-height:1.5}
.url{font:600 22px "Crimson Pro",serif;color:#92400e;margin-top:12px}
</style></head><body>
<div class="card" id="card"><div class="stars"></div><div class="sun"></div>
<svg class="temple" viewBox="0 0 120 160">
 <path d="M60 4v26" stroke="#7c2d12" stroke-width="1.6"/><path d="M61 5l26 6-26 7z" fill="#ea580c"/>
 <circle cx="60" cy="34" r="5" fill="none" stroke="#a16207" stroke-width="2"/>
 <path d="M36 150V120C36 92 42 64 50 42h20c8 22 14 50 14 78v30z" fill="#e9b872" stroke="#a8682a" stroke-width="1.5"/>
 <path d="M48 60h24M45 80h30M42 100h36M40 120h40" stroke="#b9772f" stroke-width="2"/>
 <path d="M8 150v-22l14-10h20v32zM112 150v-22l-14-10H78v32z" fill="#f2c98b" stroke="#a8682a" stroke-width="1.5"/>
 <rect x="0" y="150" width="120" height="10" fill="#a8682a"/>
</svg>
<div class="panel"><div class="toran"></div>
 <div class="site" id="site"></div><div class="ref" id="ref"></div><div class="chapter" id="chapter"></div>
 <div class="text" id="text"></div><div class="url" id="url"></div>
</div></div>
<script>
window.paint = (d) => {
  const card = document.getElementById("card");
  for (const [k, v] of Object.entries(d.vars)) card.style.setProperty(k, v);
  for (const id of ["site", "ref", "chapter", "url"]) document.getElementById(id).textContent = d[id];
  const text = document.getElementById("text");
  text.textContent = d.text;
  // Shrink the words until they fit the box
  let size = 40;
  text.style.fontSize = size + "px";
  while (size > 18 && text.scrollHeight > text.clientHeight + 2) text.style.fontSize = (size -= 2) + "px";
  return document.fonts.ready;
};
</script></body></html>`;

const shorten = (s, max) => (s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, "")}…`);

// Use the browser already on the computer when there is one; on GitHub, Playwright's own
const launch = async () => {
  for (const channel of process.env.CI ? [undefined] : ["msedge", "chrome", undefined]) {
    try {
      return await chromium.launch({ channel });
    } catch {
      // try the next one
    }
  }
  throw new Error("No browser found. Run: npx playwright install chromium");
};

const browser = await launch();

let made = 0;
// All languages at once, each in its own page
const draw = async (lang) => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(PAGE, { waitUntil: "networkidle" });
  const t = LANGS[lang];
  await mkdir(join(DIST, "og", lang), { recursive: true });
  for (let c = 1; c <= TOTAL_CHAPTERS; c++) {
    const data = JSON.parse(await readFile(join(DIST, "data", lang, `${c}.json`), "utf8"));
    const ch = chaptersData.chapters[c - 1];
    for (const verse of data.verses) {
      const first = verse.verse_no[0];
      const m = MOODS[moodOf(c, first)];
      await page.evaluate((d) => window.paint(d), {
        vars: {
          "--s1": m.sky[0],
          "--s2": m.sky[1],
          "--s3": m.sky[2],
          "--sun1": m.sun[0],
          "--sun2": m.sun[1],
          "--accent": m.accent,
          "--stars": String(m.stars),
        },
        site: t.title,
        ref: `${t.chapter} ${formatVerseNo(c, lang)} · ${t.verse} ${formatVerseNo(verse.verse_no, lang)}`,
        chapter: ch[t.chapterKey],
        text: shorten(String(verse.translation).replace(/\s+/g, " ").trim(), 280),
        url: SITE_URL.replace(/^https:\/\//, "").replace(/\/$/, ""),
      });
      await page.screenshot({ path: join(DIST, "og", lang, `${c}-${first}.jpg`), type: "jpeg", quality: 72 });
      made++;
    }
  }
  console.log(`${lang}: done`);
};
await Promise.all(langs.map(draw));
await browser.close();
console.log(`Made ${made} share pictures.`);

// Runs after `vite build`. Writes a real page for every verse in every language
// (dist/<lang>/<chapter>/<verse>/index.html), so search engines and WhatsApp see the verse,
// and a reader on slow data can start reading before the app has loaded.
// Also writes the language pages, 404.html (for any other address) and sitemap.xml.
// (No robots.txt: a project site under /gita/ can't serve one; submit sitemap.xml in Google Search Console.)
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { LANGS } from "../src/constants/i18n.js";
import { chaptersData, TOTAL_CHAPTERS, verseCount } from "../src/constants/gitaData.js";
import { SITE_ORIGIN, BASE_PATH, SITE_URL } from "../src/constants/site.js";
import { formatVerse, formatVerseNo } from "../src/utils/utils.js";
import { moodOf, moodStyle } from "../src/constants/moods.js";

const ROOT = join(import.meta.dirname, "..");
const DIST = join(ROOT, "dist");
const LANG_NAME = { odia: "Odia", telugu: "Telugu", english: "English" };

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// JSON placed inside <script>: stop "</script>" in the text from closing the tag
const safeJson = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

const shorten = (text, max = 160) => {
  const s = String(text ?? "").replace(/\s+/g, " ").trim();
  return s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
};

const pathFor = (lang, chapter, verse) => `${BASE_PATH}${lang}/${chapter}/${verse}/`;
const ogImageFor = (lang, chapter, verse) => `${SITE_URL}og/${lang}/${chapter}-${verse}.jpg`;

// Readable page shown until the app takes over (and to anyone without JavaScript)
const staticArticle = (lang, entry, ch) => {
  const t = LANGS[lang];
  const verseRef = formatVerseNo(entry.verse_no, lang);
  const words = String(entry.synonyms || "")
    .split(";")
    .map((p) => p.trim())
    .filter(Boolean);
  return `<article class="pre">
  <p class="pre-site">${esc(t.title)}</p>
  <h1>${esc(t.chapter)} ${esc(formatVerseNo(ch.number, lang))} · ${esc(t.verse)} ${esc(verseRef)}</h1>
  <p class="pre-chapter">${esc(ch[t.chapterKey])}</p>
  ${t.hasVerseText && entry.verse.length ? `<p class="pre-verse">${esc(formatVerse(entry.verse)).replace(/\n/g, "<br>")}</p>` : ""}
  <h2>${esc(t.translation)}</h2>
  <p class="pre-lead">${esc(entry.translation)}</p>
  ${words.length ? `<h2>${esc(t.synonyms)}</h2><p>${words.map(esc).join("; ")}</p>` : ""}
  ${entry.purport?.length ? `<h2>${esc(t.purport)}</h2>${entry.purport.map((p) => `<p>${esc(p)}</p>`).join("")}` : ""}
</article>`;
};

// Plain look for that page; the app's own styles take over once it loads
const STATIC_STYLE = `<style>
.pre{box-sizing:border-box;height:100dvh;overflow:auto;max-width:48rem;margin:0 auto;padding:1.5rem 1.25rem 3rem;
font-family:"Noto Sans Oriya","Noto Sans Telugu","Literata Variable",Georgia,serif;color:#5b1a0e;line-height:1.7}
.pre h1{font-size:1.5rem;margin:.25rem 0;color:#9f1239}.pre h2{font-size:1rem;margin:1.5rem 0 .25rem;color:#92400e}
.pre-site{margin:0;font-weight:700;color:#92400e}.pre-chapter{margin:0;color:#b45309}
.pre-verse{font-size:1.2rem;font-weight:600;text-align:center;color:#881337;margin:1.25rem 0}.pre-lead{font-size:1.1rem}
</style>`;

const fill = (template, { lang, title, description, canonical, alternates, ogImage, body, preload, style = "" }) => {
  const t = LANGS[lang];
  let html = template
    .replace(/<html lang="[^"]*"/, `<html lang="${t.code}"`)
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(description)}" />`);

  const head = [
    `<link rel="canonical" href="${canonical}" />`,
    ...alternates.map(([code, href]) => `<link rel="alternate" hreflang="${code}" href="${href}" />`),
    `<meta property="og:type" content="article" />`,
    `<meta property="og:site_name" content="Bhagavad Gita" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${canonical}" />`,
    ogImage && `<meta property="og:image" content="${ogImage}" />`,
    ogImage && `<meta property="og:image:width" content="1200" />`,
    ogImage && `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="${ogImage ? "summary_large_image" : "summary"}" />`,
    STATIC_STYLE,
    style,
    preload && `<script>window.__GITA__=${safeJson(preload)}</script>`,
  ]
    .filter(Boolean)
    .join("\n    ");
  html = html.replace("</head>", `    ${head}\n  </head>`);
  return html.replace('<div id="root"></div>', `<div id="root">${body}</div>`);
};

const write = async (relPath, html) => {
  const file = join(DIST, relPath);
  await mkdir(join(file, ".."), { recursive: true });
  await writeFile(file, html);
};

const template = await readFile(join(DIST, "index.html"), "utf8");
const urls = [SITE_URL];
let pages = 0;

for (const lang of Object.keys(LANGS)) {
  const t = LANGS[lang];
  urls.push(`${SITE_URL}${lang}/`);

  for (let c = 1; c <= TOTAL_CHAPTERS; c++) {
    const data = JSON.parse(await readFile(join(DIST, "data", lang, `${c}.json`), "utf8"));
    const ch = chaptersData.chapters[c - 1];

    for (let v = 1; v <= verseCount(c); v++) {
      const raw = data.verses.find((x) => x.verse_no.includes(v));
      if (!raw) throw new Error(`Missing ${lang} ${c}.${v}`);
      const entry = { ...raw, chapter: c, chapter_name: data.chapter_name };
      const first = raw.verse_no[0];
      const ref = raw.verse_no.length > 1 ? `${c}.${first}-${raw.verse_no.at(-1)}` : `${c}.${v}`;
      const native = `${formatVerseNo(c, lang)}.${formatVerseNo(raw.verse_no, lang)}`;

      const title =
        lang === "english"
          ? `Bhagavad Gita ${ref} – Meaning and Commentary`
          : `${t.title} ${native} | Bhagavad Gita ${ref} in ${LANG_NAME[lang]}`;
      // Combined verses share one main address (the first number)
      const canonical = `${SITE_ORIGIN}${pathFor(lang, c, first)}`;
      const alternates = Object.keys(LANGS).map((l) => [LANGS[l].code, `${SITE_ORIGIN}${pathFor(l, c, v)}`]);
      const mood = moodOf(c, first);

      await write(
        join(lang, String(c), String(v), "index.html"),
        fill(template, {
          lang,
          title,
          description: shorten(raw.translation),
          canonical,
          alternates,
          ogImage: ogImageFor(lang, c, first),
          body: staticArticle(lang, entry, ch),
          preload: { lang, entry },
          style: `<style>:root{${moodStyle(mood)}}</style>`,
        }),
      );
      pages++;
      if (v === first) urls.push(canonical);
    }
  }

  // Language home page: opens the reader's last verse
  await write(
    join(lang, "index.html"),
    fill(template, {
      lang,
      title: lang === "english" ? "Bhagavad Gita – Read, Listen and Ask" : `${t.title} – Bhagavad Gita in ${LANG_NAME[lang]}`,
      description: `Read the Bhagavad Gita in ${LANG_NAME[lang]}: every verse with meaning, word meanings, commentary and recitation.`,
      canonical: `${SITE_URL}${lang}/`,
      alternates: Object.keys(LANGS).map((l) => [LANGS[l].code, `${SITE_URL}${l}/`]),
      body: "",
    }),
  );
}

// Any other address (for example /gita/admin/) loads the app, which works out what to show
await writeFile(join(DIST, "404.html"), template);

await writeFile(
  join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc></url>`)
    .join("\n")}\n</urlset>\n`,
);

console.log(`Wrote ${pages} verse pages, ${urls.length} sitemap entries.`);

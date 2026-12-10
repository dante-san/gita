// Small backend for the "Ask" panel. It keeps the Gemini API key secret,
// only answers requests from our own site, and limits how often each visitor can ask.
//
// POST /ask  { lang: "odia" | "telugu", chapter, verse, question }
//   200 { answer }
//   4xx/5xx { error: "bad_input" | "forbidden" | "rate_limited" | "quota" | "generic" }

const LANG_NAMES = { odia: "Odia (ଓଡ଼ିଆ)", telugu: "Telugu (తెలుగు)" };
const VERSE_COUNTS = [47, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 35, 27, 20, 24, 28, 78];
const MAX_QUESTION = 500;
const MAX_PURPORT = 6000;

const corsHeaders = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  Vary: "Origin",
});

const json = (body, status, origin) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...(origin ? corsHeaders(origin) : {}) },
  });

async function loadVerse(env, lang, chapter, verse) {
  const res = await fetch(`${env.DATA_BASE_URL}/${lang}/${chapter}.json`, {
    cf: { cacheTtl: 86400, cacheEverything: true },
  });
  if (!res.ok) throw new Error(`data ${res.status}`);
  const data = await res.json();
  const entry = data.verses.find((v) => v.verse_no.includes(verse));
  if (!entry) throw new Error("verse not found");
  return { ...entry, chapter_name: data.chapter_name };
}

function buildPrompt(lang, chapter, entry, question) {
  const language = LANG_NAMES[lang];
  const verseNo = entry.verse_no.length > 1 ? `${entry.verse_no[0]}-${entry.verse_no.at(-1)}` : entry.verse_no[0];
  const purport = entry.purport.join("\n\n").slice(0, MAX_PURPORT);

  const system =
    `You are a kind, humble guide to the Bhagavad Gita. Reply ONLY in ${language}, in simple everyday words ` +
    `that a school student can follow. Base your answer on the verse, translation and commentary given. ` +
    `Keep it short: 2 to 4 small paragraphs. Use plain text only, no markdown, no headings, no asterisks. ` +
    `If the question has nothing to do with the Gita or the verse, gently say so and bring it back to the verse's teaching. ` +
    `Never give medical, legal or money advice. Do not make up verses or quotes.`;

  const user =
    `Chapter ${chapter} (${entry.chapter_name}), verse ${verseNo}.\n\n` +
    `Verse:\n${entry.verse.join("\n")}\n\n` +
    `Translation:\n${entry.translation}\n\n` +
    `Commentary:\n${purport}\n\n` +
    `Reader's question:\n${question}`;

  return { system, user };
}

async function askGemini(env, { system, user }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { temperature: 0.6, maxOutputTokens: 1024 },
    }),
  });

  if (res.status === 429) return { error: "quota" };
  if (!res.ok) {
    console.error("gemini", res.status, await res.text());
    return { error: "generic" };
  }
  const data = await res.json();
  const answer = (data.candidates?.[0]?.content?.parts ?? [])
    .map((p) => p.text ?? "")
    .join("")
    .trim();
  return answer ? { answer } : { error: "generic" };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim());
    const okOrigin = allowed.includes(origin) ? origin : null;
    const { pathname } = new URL(request.url);

    if (pathname !== "/ask") return json({ error: "not_found" }, 404, okOrigin);
    if (!okOrigin) return json({ error: "forbidden" }, 403);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(okOrigin) });
    if (request.method !== "POST") return json({ error: "bad_input" }, 405, okOrigin);

    if (env.AI_LIMITER) {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const { success } = await env.AI_LIMITER.limit({ key: ip });
      if (!success) return json({ error: "rate_limited" }, 429, okOrigin);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "bad_input" }, 400, okOrigin);
    }
    const lang = body?.lang;
    const chapter = Number(body?.chapter);
    const verse = Number(body?.verse);
    const question = typeof body?.question === "string" ? body.question.trim() : "";
    const valid =
      LANG_NAMES[lang] &&
      Number.isInteger(chapter) &&
      chapter >= 1 &&
      chapter <= 18 &&
      Number.isInteger(verse) &&
      verse >= 1 &&
      verse <= VERSE_COUNTS[chapter - 1] &&
      question.length > 0 &&
      question.length <= MAX_QUESTION;
    if (!valid) return json({ error: "bad_input" }, 400, okOrigin);

    if (!env.GEMINI_API_KEY) {
      console.error("GEMINI_API_KEY is not set");
      return json({ error: "generic" }, 500, okOrigin);
    }

    try {
      // Verse text is loaded here, never taken from the request, so callers can't swap in their own prompt.
      const entry = await loadVerse(env, lang, chapter, verse);
      const result = await askGemini(env, buildPrompt(lang, chapter, entry, question));
      return json(result, result.answer ? 200 : result.error === "quota" ? 429 : 502, okOrigin);
    } catch (err) {
      console.error(err);
      return json({ error: "generic" }, 502, okOrigin);
    }
  },
};

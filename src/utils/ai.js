// Talks to Google Gemini straight from the browser.
// The only setup needed is VITE_GEMINI_API_KEY (see README for locking the key to this site).
const KEY = import.meta.env.VITE_GEMINI_API_KEY || "";
const MODEL = import.meta.env.VITE_GEMINI_MODEL || "gemini-flash-lite-latest";
const MAX_PURPORT = 6000;
const MAX_HISTORY_TURNS = 3;

export const aiEnabled = Boolean(KEY);

const LANG_NAMES = { odia: "Odia (ଓଡ଼ିଆ)", telugu: "Telugu (తెలుగు)" };

const systemPrompt = (lang, entry) => {
  const nums = entry.verse_no;
  const verseNo = nums.length > 1 ? `${nums[0]}-${nums[nums.length - 1]}` : nums[0];
  return (
    `You are a kind, humble guide to the Bhagavad Gita. Reply ONLY in ${LANG_NAMES[lang]}, in simple everyday ` +
    `words a school student can follow. Base every answer on the verse, translation and commentary below. ` +
    `Keep it short: 2 to 4 small paragraphs. Plain text only: no markdown, no headings, no asterisks. ` +
    `If a question has nothing to do with the Gita or this verse, gently say so and bring it back to the verse's teaching. ` +
    `Never give medical, legal or money advice. Never make up verses or quotes.\n\n` +
    `Chapter ${entry.chapter} (${entry.chapter_name}), verse ${verseNo}.\n\n` +
    `Verse:\n${entry.verse.join("\n")}\n\n` +
    `Translation:\n${entry.translation}\n\n` +
    `Commentary:\n${entry.purport.join("\n\n").slice(0, MAX_PURPORT)}`
  );
};

// The model sometimes adds markdown anyway; show it as plain text.
export const toPlainText = (text) =>
  text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/^\s*[*-]\s+/gm, "• ");

const errorFor = (status) => {
  if (status === 429) return "quota";
  if (status === 400 || status === 401 || status === 403) return "key";
  return "generic";
};

/**
 * Streams an answer. Calls onText(fullTextSoFar) as text arrives and resolves with the full text.
 * history: [{ q, a }] earlier turns about the same verse. Throws Error(code) with code in
 * "quota" | "key" | "generic".
 */
export async function askGemini({ lang, entry, history = [], question, signal, onText }) {
  if (!KEY) throw new Error("key");

  const contents = [];
  for (const turn of history.slice(-MAX_HISTORY_TURNS)) {
    contents.push({ role: "user", parts: [{ text: turn.q }] });
    contents.push({ role: "model", parts: [{ text: turn.a }] });
  }
  contents.push({ role: "user", parts: [{ text: question }] });

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:streamGenerateContent?alt=sse`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt(lang, entry) }] },
        contents,
        generationConfig: { temperature: 0.6, maxOutputTokens: 1024 },
      }),
      signal,
    },
  );

  if (!res.ok || !res.body) {
    console.error("Gemini error", res.status, await res.text().catch(() => ""));
    throw new Error(errorFor(res.status));
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      try {
        const chunk = JSON.parse(line.slice(5));
        const piece = (chunk.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");
        if (piece) {
          text += piece;
          onText?.(toPlainText(text));
        }
      } catch {
        // partial or keep-alive line; ignore
      }
    }
  }

  if (!text.trim()) throw new Error("generic");
  return toPlainText(text).trim();
}

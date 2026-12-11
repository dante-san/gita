import toast from "react-hot-toast";
import { LANGS } from "../constants/i18n";
import { formatVerse, formatVerseNo } from "./utils";
import { buildPath } from "./route";
import { SITE_ORIGIN } from "../constants/site";

// Share a verse through the phone's own share menu (WhatsApp etc.); on computers without
// one, copy the text and link instead.
export const shareVerse = async (lang, entry) => {
  const t = LANGS[lang];
  const ref = `${t.chapter} ${formatVerseNo(entry.chapter, lang)} · ${t.verse} ${formatVerseNo(entry.verse_no, lang)}`;
  const url = `${SITE_ORIGIN}${buildPath({ lang, chapter: entry.chapter, verse: entry.verse_no[0] })}`;
  const verse = t.hasVerseText ? formatVerse(entry.verse) : "";
  const text = [`${t.title} – ${ref}`, verse, entry.translation].filter(Boolean).join("\n\n");

  if (navigator.share) {
    try {
      await navigator.share({ title: `${t.title} – ${ref}`, text, url });
      return;
    } catch (err) {
      if (err?.name === "AbortError") return; // closed the share menu
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n\n${url}`);
    toast.success(t.linkCopied, { id: "share" });
  } catch {
    toast(url, { id: "share", duration: 6000 });
  }
};

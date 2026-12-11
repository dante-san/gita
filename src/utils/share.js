import toast from "react-hot-toast";
import { LANGS } from "../constants/i18n";
import { formatVerse, formatVerseNo } from "./utils";
import { buildPath } from "./route";
import { SITE_ORIGIN } from "../constants/site";

// The verse as a share-picture row; the picture code loads only when someone goes to share
const asRow = (entry) => ({ chapter: entry.chapter, verseNo: entry.verse_no, meaning: entry.translation, text: (entry.verse || []).join("\n") });
const pictureCode = () => import("./versePicture");

// Start making the picture as soon as a finger or mouse reaches the share button, so it is
// ready by the time the tap is done (phones only allow sharing right after a tap).
export const prepareShare = (lang, entry) => {
  pictureCode()
    .then((m) => m.versePicture(lang, asRow(entry)).file)
    .catch(() => {});
};

// Share a verse: its picture with a link back to the site. If the picture can't be made or
// shared, the plain text and link are shared instead.
export const shareVerse = async (lang, entry) => {
  try {
    const { shareVersePicture } = await pictureCode();
    if (await shareVersePicture(lang, asRow(entry))) return;
  } catch {
    // fall back to the link below
  }
  await shareLink(lang, entry);
};

// The phone's own share menu (WhatsApp etc.) with the verse text and link; on computers without
// one, copy them instead.
const shareLink = async (lang, entry) => {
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

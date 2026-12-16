// Where the site lives. Change both lines (and vite.config.js `base`) if the repo is renamed.
export const SITE_ORIGIN = "https://bhagabata-gita.vercel.app";
export const BASE_PATH = "/gita/";
export const SITE_URL = `${SITE_ORIGIN}${BASE_PATH}`;

// Which share picture to make (the share button on a verse, and "Share picture" in search):
//   "v1" – Meaning card: the meaning alone, large, on the glass panel.
//   "v2" – Shloka card: the shloka (in the reader's script; Devanagari for English) above the
//          meaning. Falls back to v1 for a verse with no shloka text.
export const SHARE_PICTURE = "v2";

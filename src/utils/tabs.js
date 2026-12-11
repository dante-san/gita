import { LANGS } from "../constants/i18n";

// "ai" is a tab on phones only; big screens show the AI in its own column.
const TAB_IDS = ["translation", "synonyms", "purport", "ai"];

// English shows the meaning in the verse card, so it has no separate meaning tab
export const tabIdsFor = (lang) => TAB_IDS.filter((id) => LANGS[lang].hasVerseText || id !== "translation");

// The tab to show: falls back to the first tab when the chosen one does not exist in this language
export const visibleTab = (lang, tab) => (tabIdsFor(lang).includes(tab) ? tab : tabIdsFor(lang)[0]);

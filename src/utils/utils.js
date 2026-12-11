import { LANGS } from "../constants/i18n.js";

// 47 -> "୪୭" (Odia) or "౪౭" (Telugu)
export const toNativeDigits = (n, lang) => {
  const zero = LANGS[lang]?.digitZero;
  if (!zero) return String(n);
  return String(n).replace(/[0-9]/g, (d) => String.fromCharCode(zero + Number(d)));
};

// [16, 17, 18] -> "୧୬–୧୮"
export const formatVerseNo = (verseNo, lang) => {
  const nums = Array.isArray(verseNo) ? verseNo : [verseNo];
  const first = toNativeDigits(nums[0], lang);
  return nums.length > 1 ? `${first}–${toNativeDigits(nums[nums.length - 1], lang)}` : first;
};

// Combined verses come as an array: show them with a blank line between.
export const formatVerse = (verse) => {
  if (!verse) return "";
  // A no-break space keeps the end marks (। ॥) on the line they close
  return (Array.isArray(verse) ? verse : [verse])
    .map((v) =>
      v
        .trim()
        .replace(/ +(?=[।॥|])/g, " ")
        // and the verse number glued to the marks around it (।।୧।।), so it never breaks apart
        .replace(/([।॥|])(?=[0-9୦-୯౦-౯])/g, "$1⁠")
        .replace(/([0-9୦-୯౦-౯])(?=[।॥|])/g, "$1⁠"),
    )
    .join("\n\n");
};

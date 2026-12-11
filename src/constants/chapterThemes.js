// Read mode's look for each chapter: a pattern that fits what the chapter is about, and colours.
// deep: the background; a, b, c: the drifting lights; gold: the Konark wheel, pattern and accents.
import conch from "../assets/patterns/ch-conch.svg";
import rays from "../assets/patterns/ch-rays.svg";
import chakra from "../assets/patterns/ch-chakra.svg";
import flame from "../assets/patterns/ch-flame.svg";
import waves from "../assets/patterns/ch-waves.svg";
import diya from "../assets/patterns/ch-diya.svg";
import pearls from "../assets/patterns/ch-pearls.svg";
import sunmoon from "../assets/patterns/ch-sunmoon.svg";
import phula from "../assets/patterns/ch-phula.svg";
import peacock from "../assets/patterns/ch-peacock.svg";
import stars from "../assets/patterns/ch-stars.svg";
import lotus from "../assets/patterns/ch-lotus.svg";
import sprouts from "../assets/patterns/ch-sprouts.svg";
import triad from "../assets/patterns/ch-triad.svg";
import leaf from "../assets/patterns/ch-leaf.svg";
import jhoti from "../assets/patterns/jhoti.svg";
import kumbha from "../assets/patterns/ch-kumbha.svg";
import birds from "../assets/patterns/ch-birds.svg";

const theme = (pattern, deep, a, b, c, gold) => ({ pattern, deep, a, b, c, gold });

export const CHAPTER_THEMES = {
  1: theme(conch, "#0e0a1f", "#4c3f78", "#7a4a6a", "#9a3412", "#e6c28a"), // the conches sound; Arjuna's grief: dusk
  2: theme(rays, "#160b0a", "#c2410c", "#d97706", "#be185d", "#fcd34d"), // knowledge dawns: sunrise
  3: theme(chakra, "#170a06", "#b45309", "#b91c1c", "#d97706", "#fbbf24"), // the wheel of action (3.16)
  4: theme(flame, "#1a0705", "#ea580c", "#991b1b", "#ca8a04", "#fde68a"), // the fire of knowledge (4.37)
  5: theme(waves, "#04121a", "#0e7490", "#be185d", "#0891b2", "#f9a8d4"), // a lotus leaf, untouched by water (5.10)
  6: theme(diya, "#031614", "#0f766e", "#1e3a8a", "#0d9488", "#fde68a"), // a lamp in a windless place (6.19)
  7: theme(pearls, "#06140d", "#15803d", "#0f766e", "#a16207", "#f5e6b8"), // pearls on a thread (7.7)
  8: theme(sunmoon, "#0b0a1f", "#4338ca", "#b45309", "#475569", "#fcd9a0"), // the paths of light and dark (8.24–25)
  9: theme(phula, "#12061c", "#7e22ce", "#be185d", "#b45309", "#f5d08a"), // a leaf, a flower, offered with love (9.26)
  10: theme(peacock, "#140d02", "#d97706", "#ca8a04", "#c2410c", "#fef08a"), // His glories
  11: theme(stars, "#05041a", "#6d28d9", "#0369a1", "#be185d", "#c7d2fe"), // the cosmic form
  12: theme(lotus, "#1a0612", "#be185d", "#db2777", "#c2410c", "#fbcfe8"), // devotion
  13: theme(sprouts, "#0b1206", "#4d7c0f", "#a16207", "#3f6212", "#d9f99d"), // the field and its knower
  14: theme(triad, "#0d0d12", "#9ca3af", "#b91c1c", "#334155", "#f5f5f4"), // the three gunas: white, red, dark
  15: theme(leaf, "#04140a", "#166534", "#15803d", "#a16207", "#bbf7d0"), // the ashvattha tree (15.1)
  16: theme(jhoti, "#120507", "#b91c1c", "#a16207", "#4c1d95", "#fcd34d"), // the divine and the demonic
  17: theme(kumbha, "#170903", "#ea580c", "#d97706", "#92400e", "#fed7aa"), // three kinds of faith and offering
  18: theme(birds, "#0a0d1f", "#d97706", "#db2777", "#0284c7", "#fff7d6"), // freedom
};

export const chapterTheme = (chapter) => CHAPTER_THEMES[chapter] || CHAPTER_THEMES[2];

// As CSS variables for read mode
export const themeVars = (chapter) => {
  const t = chapterTheme(chapter);
  return {
    "--read-deep": t.deep,
    "--read-a": t.a,
    "--read-b": t.b,
    "--read-c": t.c,
    "--read-gold": t.gold,
    "--read-pattern": `url("${t.pattern}")`,
  };
};

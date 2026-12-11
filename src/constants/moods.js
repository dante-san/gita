// Each verse has a mood, and the page takes on that mood's colours: the sky behind the temple,
// the sun (or stars), the glow on the page and the thin accent lines. Buttons keep the same red,
// so the app always feels like one place.
//
// Which verse has which mood lives in moodTags.js (made once by scripts/tag-moods.mjs, then
// hand-editable). A verse with no tag takes its chapter's mood.
import { MOOD_TAGS } from "./moodTags.js";

export const MOODS = {
  // Arjuna's sorrow and doubt: a low evening sun
  dusk: {
    label: "Sorrow",
    sky: ["#f9d3b4", "#eeb0a6", "#cf8f9e"],
    glow: "rgba(225, 120, 130, 0.26)",
    sun: ["#ffe9d6", "#f6a98a"],
    ray: "rgba(255, 214, 190, 0.45)",
    accent: "#be4b5c",
    tint: "#fbefeb",
    ink: "#6b1d2a",
    inkSoft: "#8a3b3b",
    stars: 0,
  },
  // The battlefield, conches and warriors: hot red-orange
  battle: {
    label: "Battle",
    sky: ["#fdd4a3", "#f6a77f", "#e27c62"],
    glow: "rgba(234, 88, 12, 0.24)",
    sun: ["#fff1d0", "#fb923c"],
    ray: "rgba(255, 220, 170, 0.5)",
    accent: "#c2410c",
    tint: "#fdf0e4",
    ink: "#6b1a0e",
    inkSoft: "#8a3412",
    stars: 0,
  },
  // Knowledge and teaching: sunrise gold (the app's own colours)
  dawn: {
    label: "Knowledge",
    sky: ["#fde7b0", "#fcd9a4", "#fbd0b0"],
    glow: "rgba(251, 191, 36, 0.28)",
    sun: ["#fff7d6", "#fde68a"],
    ray: "rgba(255, 237, 180, 0.55)",
    accent: "#ea8a1a",
    tint: "#fff6e8",
    ink: "#7f1d1d",
    inkSoft: "#78350f",
    stars: 0,
  },
  // Meditation and a steady mind: a cool, quiet morning
  calm: {
    label: "Peace",
    sky: ["#dcefe6", "#eef0d6", "#f8e6c4"],
    glow: "rgba(110, 180, 150, 0.22)",
    sun: ["#fffbea", "#f3e3a2"],
    ray: "rgba(255, 250, 220, 0.5)",
    accent: "#3f8f74",
    tint: "#f5f8ef",
    ink: "#1f4d3f",
    inkSoft: "#3d5f45",
    stars: 0,
  },
  // Devotion and love for God: lotus pink
  devotion: {
    label: "Devotion",
    sky: ["#fde4e8", "#f9cfe0", "#f6c3cf"],
    glow: "rgba(236, 72, 153, 0.2)",
    sun: ["#fff1f4", "#f9b4c8"],
    ray: "rgba(255, 226, 236, 0.55)",
    accent: "#d0457b",
    tint: "#fdf1f4",
    ink: "#701a45",
    inkSoft: "#8a2c55",
    stars: 0,
  },
  // God's divine glories: bright noon gold
  glory: {
    label: "Glory",
    sky: ["#fff4c8", "#fde68a", "#fcd56a"],
    glow: "rgba(250, 204, 21, 0.3)",
    sun: ["#ffffff", "#fde047"],
    ray: "rgba(255, 250, 200, 0.7)",
    accent: "#ca8a04",
    tint: "#fffae6",
    ink: "#713f12",
    inkSoft: "#854d0e",
    stars: 0,
  },
  // The cosmic form, creation and the eternal: a night sky full of stars
  cosmic: {
    label: "Cosmic",
    sky: ["#1e1b4b", "#33296e", "#5b2c83"],
    glow: "rgba(99, 102, 241, 0.2)",
    sun: ["#f5f3ff", "#c4b5fd"],
    ray: "rgba(221, 214, 254, 0.25)",
    accent: "#6d4fd1",
    tint: "#f6f4fd",
    ink: "#fdf4ff",
    inkSoft: "#ddd6fe",
    stars: 1,
  },
  // Letting go and renunciation: deep saffron
  saffron: {
    label: "Letting go",
    sky: ["#ffe1bf", "#fdba74", "#f9944a"],
    glow: "rgba(249, 115, 22, 0.28)",
    sun: ["#fff3e0", "#fdba74"],
    ray: "rgba(255, 228, 196, 0.55)",
    accent: "#e1620f",
    tint: "#fff3e6",
    ink: "#6b1d0e",
    inkSoft: "#7c2d12",
    stars: 0,
  },
};

// Mood for a whole chapter, used when a verse has no tag of its own
const CHAPTER_MOOD = [
  null,
  "battle", // 1 Arjuna's sorrow on the battlefield
  "dawn", // 2
  "dawn", // 3
  "dawn", // 4
  "calm", // 5
  "calm", // 6 meditation
  "glory", // 7
  "cosmic", // 8 the eternal
  "devotion", // 9
  "glory", // 10 divine glories
  "cosmic", // 11 the cosmic form
  "devotion", // 12 the path of devotion
  "dawn", // 13
  "dawn", // 14
  "cosmic", // 15 the eternal tree
  "dawn", // 16
  "dawn", // 17
  "saffron", // 18 letting go
];

export const moodOf = (chapter, verse) => {
  const tag = MOOD_TAGS[`${chapter}.${verse}`];
  return MOODS[tag] ? tag : CHAPTER_MOOD[chapter] || "dawn";
};

// CSS variables for a mood, as "name: value;" text (used on the page and in the built pages)
export const moodVars = (mood) => {
  const m = MOODS[mood] || MOODS.dawn;
  return {
    "--sky-1": m.sky[0],
    "--sky-2": m.sky[1],
    "--sky-3": m.sky[2],
    "--glow": m.glow,
    "--sun-core": m.sun[0],
    "--sun-mid": m.sun[1],
    "--ray": m.ray,
    "--accent": m.accent,
    "--tint": m.tint,
    "--sky-ink": m.ink,
    "--sky-ink-soft": m.inkSoft,
    "--stars": String(m.stars),
  };
};

export const moodStyle = (mood) =>
  Object.entries(moodVars(mood))
    .map(([k, v]) => `${k}:${v}`)
    .join(";");

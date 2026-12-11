// Draws a verse's picture to share (1080 × 1350, the shape phones show best): a bold abstract
// background (glowing light, silk-like ribbons, a jhoti-style mandala, fine stars and grain) in
// colours that belong to that verse, and the meaning on a frosted glass panel.

const W = 1080;
const H = 1350;

// [deep, middle, glow, glow 2, highlight]
const PALETTES = [
  ["#2a0a2e", "#7a1f3d", "#ff7a18", "#ffd166", "#ff3d7f"], // saffron dusk
  ["#0b1033", "#2b2d7c", "#f9b234", "#7b5cff", "#ffd27a"], // indigo and gold
  ["#3a0828", "#a4135a", "#ff8fab", "#ffb347", "#ffd6e0"], // lotus
  ["#03211f", "#0b5d5a", "#2ec4b6", "#f6c445", "#7bdff2"], // peacock
  ["#1c0700", "#8a1c00", "#ff5f1f", "#ffc93c", "#ff8c42"], // ember
  ["#120a2a", "#4b1d6b", "#ff6ec7", "#5ee7ff", "#ffd36e"], // twilight
];

const FONTS = {
  english: { text: '"Literata Variable", Georgia, serif', ui: '"Figtree Variable", system-ui, sans-serif' },
  odia: { text: '"Noto Sans Oriya", sans-serif', ui: '"Noto Sans Oriya", sans-serif' },
  telugu: { text: '"Noto Sans Telugu", sans-serif', ui: '"Noto Sans Telugu", sans-serif' },
};

// Small repeatable random numbers, so the same verse always gives the same picture
const randomFrom = (seedText) => {
  let s = 0;
  for (const c of seedText) s = (Math.imul(s, 31) + c.charCodeAt(0)) | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const hexA = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

// mix a colour with white (0 = the colour, 1 = white)
const lighten = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.round(v + (255 - v) * k);
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
};

function background(g, pal, rnd) {
  const [deep, mid, glow, glow2, hi] = pal;
  const base = g.createLinearGradient(0, 0, W, H);
  base.addColorStop(0, deep);
  base.addColorStop(0.55, mid);
  base.addColorStop(1, deep);
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);

  // Big soft pools of light
  g.globalCompositeOperation = "screen";
  for (let i = 0; i < 7; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 320 + rnd() * 520;
    const c = [glow, glow2, hi][i % 3];
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, hexA(c, 0.85));
    grad.addColorStop(0.45, hexA(c, 0.3));
    grad.addColorStop(1, hexA(c, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  }

  // Silk ribbons: many fine lines following the same slow wave
  g.globalCompositeOperation = "lighter";
  for (let k = 0; k < 3; k++) {
    const baseY = H * (0.18 + k * 0.32) + (rnd() - 0.5) * 120;
    const amp = 90 + rnd() * 140;
    const freq = 0.0028 + rnd() * 0.002;
    const phase = rnd() * Math.PI * 2;
    const tilt = (rnd() - 0.5) * 0.5;
    const stroke = g.createLinearGradient(0, 0, W, 0);
    stroke.addColorStop(0, hexA(k % 2 ? glow2 : glow, 0));
    stroke.addColorStop(0.3, hexA(k % 2 ? glow2 : glow, 0.22));
    stroke.addColorStop(0.7, hexA(hi, 0.22));
    stroke.addColorStop(1, hexA(hi, 0));
    g.strokeStyle = stroke;
    for (let i = 0; i < 70; i++) {
      g.lineWidth = i % 17 === 0 ? 3 : 1.4; // a few brighter strands
      g.beginPath();
      for (let x = -20; x <= W + 20; x += 12) {
        const y = baseY + tilt * x + Math.sin(x * freq + phase + i * 0.035) * (amp + i * 0.8) + i * 1.6;
        if (x === -20) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  g.globalCompositeOperation = "source-over";

  // A jhoti-style mandala behind the words: rings of lotus petals and dots
  const cx = W / 2;
  const cy = H * 0.5;
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = "rgba(255,255,255,0.14)";
  g.fillStyle = "rgba(255,255,255,0.16)";
  g.lineWidth = 2;
  for (const [count, r0, r1, w] of [
    [8, 60, 150, 40],
    [16, 170, 280, 36],
    [24, 300, 420, 30],
    [36, 440, 540, 22],
  ]) {
    for (let i = 0; i < count; i++) {
      g.save();
      g.rotate((i / count) * Math.PI * 2 + r0 * 0.01);
      g.beginPath();
      g.moveTo(0, -r0);
      g.quadraticCurveTo(w, -(r0 + r1) / 2, 0, -r1);
      g.quadraticCurveTo(-w, -(r0 + r1) / 2, 0, -r0);
      g.stroke();
      g.restore();
    }
    g.beginPath();
    g.arc(0, 0, r1 + 12, 0, Math.PI * 2);
    g.stroke();
  }
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    g.beginPath();
    g.arc(Math.cos(a) * 575, Math.sin(a) * 575, 3, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();

  // A glowing orb with rings, off to one side
  const ox = W * (rnd() < 0.5 ? 0.82 : 0.18);
  const oy = H * (0.1 + rnd() * 0.12);
  g.globalCompositeOperation = "screen";
  const orb = g.createRadialGradient(ox, oy, 0, ox, oy, 260);
  orb.addColorStop(0, "rgba(255,255,255,0.95)");
  orb.addColorStop(0.18, hexA(hi, 0.9));
  orb.addColorStop(0.45, hexA(glow, 0.45));
  orb.addColorStop(1, hexA(glow, 0));
  g.fillStyle = orb;
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "source-over";
  g.strokeStyle = hexA(hi, 0.35);
  for (const [r, w] of [
    [120, 2],
    [170, 1.2],
    [230, 0.8],
  ]) {
    g.lineWidth = w;
    g.beginPath();
    g.arc(ox, oy, r, 0, Math.PI * 2);
    g.stroke();
  }

  // Tiny stars and dust
  for (let i = 0; i < 160; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = rnd() < 0.08 ? 2.4 : 0.6 + rnd() * 1.2;
    g.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.6})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  // Darker edges
  const vig = g.createRadialGradient(cx, cy, H * 0.3, cx, cy, H * 0.78);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.35)");
  g.fillStyle = vig;
  g.fillRect(0, 0, W, H);

  // Fine grain, like printed paper
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const tg = tile.getContext("2d");
  const img = tg.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = rnd() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 14;
  }
  tg.putImageData(img, 0, 0);
  g.fillStyle = g.createPattern(tile, "repeat");
  g.fillRect(0, 0, W, H);
}

// Today's date in the reader's language. Browsers have no Odia month names, so they are here.
const ODIA_MONTHS = ["ଜାନୁଆରୀ", "ଫେବୃଆରୀ", "ମାର୍ଚ୍ଚ", "ଅପ୍ରେଲ", "ମେ", "ଜୁନ", "ଜୁଲାଇ", "ଅଗଷ୍ଟ", "ସେପ୍ଟେମ୍ବର", "ଅକ୍ଟୋବର", "ନଭେମ୍ବର", "ଡିସେମ୍ବର"];
const odiaDigits = (n) => String(n).replace(/\d/g, (d) => String.fromCharCode(0x0b66 + Number(d)));
function dateText(lang) {
  const d = new Date();
  if (lang === "odia") return `${odiaDigits(d.getDate())} ${ODIA_MONTHS[d.getMonth()]} ${odiaDigits(d.getFullYear())}`;
  return d.toLocaleDateString(lang === "telugu" ? "te-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" });
}

const roundRect = (g, x, y, w, h, r) => {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};

const wrap = (g, text, maxWidth) => {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
};

/**
 * Draws the picture and returns the canvas.
 * row: { chapter, verseNo, meaning }. heading: the line at the top (the chapter's name, or
 * "Verse of the day"); withDate adds today's date under it. labels: { title, chapter, verse } in
 * the reader's language; site: address shown at the foot.
 * shloka + shlokaFont: given, the picture is the "v2" Shloka card (shloka above the meaning);
 * left out, it is the "v1" Meaning card.
 */
export async function drawVerseCard({ lang, row, heading: headingText, withDate = false, labels, site, verseNoText, shloka = "", shlokaFont = "" }) {
  const fonts = FONTS[lang] ?? FONTS.english;
  // make sure the reading font is ready before drawing with it
  try {
    await Promise.all([
      document.fonts.load(`500 48px ${fonts.text}`, row.meaning.slice(0, 40)),
      document.fonts.load(`600 28px ${fonts.ui}`, headingText),
      shloka && document.fonts.load(`600 48px ${shlokaFont}`, shloka.slice(0, 20)),
    ]);
  } catch {
    // draw with whatever font is there
  }

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  const rnd = randomFrom(`${row.chapter}-${row.verseNo[0]}`);
  const pal = PALETTES[Math.floor(rnd() * PALETTES.length)];
  background(g, pal, rnd);

  // Frosted glass panel: the background, blurred, inside a rounded box
  const px = 90;
  const py = 300;
  const pw = W - px * 2;
  const ph = 760;
  g.save();
  roundRect(g, px, py, pw, ph, 48);
  g.clip();
  if ("filter" in g) {
    g.filter = "blur(22px) saturate(1.4)";
    g.drawImage(canvas, 0, 0);
    g.filter = "none";
  }
  g.fillStyle = "rgba(10,0,20,0.28)"; // dark glass: the words stand out, the colours stay rich around it
  g.fillRect(px, py, pw, ph);
  const sheen = g.createLinearGradient(px, py, px + pw, py + ph);
  sheen.addColorStop(0, "rgba(255,255,255,0.14)");
  sheen.addColorStop(0.5, "rgba(255,255,255,0)");
  g.fillStyle = sheen;
  g.fillRect(px, py, pw, ph);
  g.restore();
  roundRect(g, px, py, pw, ph, 48);
  const edge = g.createLinearGradient(px, py, px + pw, py + ph);
  edge.addColorStop(0, "rgba(255,255,255,0.6)");
  edge.addColorStop(0.5, "rgba(255,255,255,0.15)");
  edge.addColorStop(1, hexA(pal[4], 0.6));
  g.strokeStyle = edge;
  g.lineWidth = 2.5;
  g.stroke();

  // Heading (a soft dark shadow keeps every line readable over bright light)
  g.shadowColor = "rgba(20,0,20,0.6)";
  g.shadowBlur = 16;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  // the heading and date sit on a small dark pill, so bright light behind never hides them
  const heading = lang === "english" ? `✦  ${headingText.toUpperCase()}  ✦` : `✦  ${headingText}  ✦`;
  g.font = `600 34px ${fonts.ui}`;
  if ("letterSpacing" in g && lang === "english") g.letterSpacing = "6px";
  const hw = Math.max(g.measureText(heading).width, 360) + 90;
  g.shadowBlur = 0;
  const pillTop = withDate ? 118 : 128;
  roundRect(g, (W - hw) / 2, pillTop, hw, withDate ? 130 : 84, 40);
  g.fillStyle = "rgba(15,0,25,0.38)";
  g.fill();
  g.strokeStyle = "rgba(255,255,255,0.18)";
  g.lineWidth = 1.5;
  g.stroke();
  g.fillStyle = pal[4];
  g.fillText(heading, W / 2, withDate ? 172 : 182);
  if ("letterSpacing" in g) g.letterSpacing = "0px";
  if (withDate) {
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.font = `500 30px ${fonts.ui}`;
    g.fillText(dateText(lang), W / 2, 222);
  }
  g.shadowBlur = 16;

  const inner = pw - 120;
  if (shloka) {
    drawShlokaAndMeaning(g, { shloka, shlokaFont, meaning: row.meaning, textFont: fonts.text, px, py, pw, ph, inner, pal });
  } else {
    drawMeaning(g, { meaning: row.meaning, textFont: fonts.text, px, py, pw, ph, inner, pal });
  }

  // Where it is from
  footer(g, { fonts, labels, verseNoText, site, py, ph });
  return canvas;
}

// v1 – Meaning card: the meaning as big as fits, between big quote marks
function drawMeaning(g, { meaning, textFont, px, py, pw, ph, inner, pal }) {
  let size = 62;
  let lines = [];
  for (; size >= 30; size -= 2) {
    g.font = `500 ${size}px ${textFont}`;
    lines = wrap(g, meaning, inner);
    if (lines.length * size * 1.45 <= ph - 200) break;
  }
  if (size < 30) {
    // a very long meaning: smallest size, and cut with "…" (the link has the rest)
    size = 30;
    g.font = `500 ${size}px ${textFont}`;
    const most = Math.floor((ph - 200) / (size * 1.45));
    lines = lines.slice(0, most);
    lines[most - 1] = `${lines[most - 1].replace(/[\s,;:.।]+$/u, "")}…`;
  }
  const lineH = size * 1.45;
  const top = py + (ph - lines.length * lineH) / 2 + size * 0.85;
  g.fillStyle = "#fff";
  g.shadowColor = "rgba(0,0,0,0.35)";
  g.shadowBlur = 18;
  lines.forEach((l, i) => g.fillText(l, W / 2, top + i * lineH));
  g.shadowBlur = 0;
  // big quote marks
  g.fillStyle = hexA(pal[4], 0.9);
  g.font = `700 120px Georgia, serif`;
  g.fillText("“", px + 70, py + 120);
  g.fillText("”", px + pw - 70, py + ph - 20);
}

// The shloka as half-verse lines: a line that does not end in a danda (। ॥ |) is the first quarter
// of a half-verse, so the next line joins it. The speaker's line ("… uvaca") stays alone.
const halfVerses = (shloka) =>
  shloka
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .reduce((out, l) => {
      const last = out[out.length - 1];
      const open = last && !/[।॥|][\s\p{N}।॥|]*$/u.test(last) && !/(वाच|ବାଚ|వాచ)\s*$/u.test(last);
      if (open) out[out.length - 1] = `${last} ${l}`;
      else out.push(l);
      return out;
    }, []);

// v2 – Shloka card: the shloka in warm gold, a small ornament, then the meaning in white. Both
// shrink together until they fit; a very long meaning is cut with "…". Each line of the shloka
// stays on one line: its size is cut down until the longest line fits the width.
function drawShlokaAndMeaning(g, { shloka, shlokaFont, meaning, textFont, py, ph, pw, inner, pal }) {
  const room = ph - 130;
  const sLinesAll = halfVerses(shloka);
  g.font = `600 100px ${shlokaFont}`;
  const widest = Math.max(1, ...sLinesAll.map((l) => g.measureText(l).width));
  const sMax = Math.floor((100 * (pw - 70)) / widest); // the largest size at which every line fits
  const GAP = 84; // ornament between the two
  let scale = 1;
  let sScale = 1; // the shloka alone shrinks further when it is very long (several verses together)
  let sLines = [];
  let mLines = [];
  let sSize;
  let mSize;
  const measure = () => {
    sSize = Math.min(Math.round(46 * scale * sScale), sMax);
    mSize = Math.round(42 * scale);
    sLines = sLinesAll;
    g.font = `500 ${mSize}px ${textFont}`;
    mLines = wrap(g, meaning, inner);
    return sLines.length * sSize * 1.6 + GAP + mLines.length * mSize * 1.45;
  };
  while (measure() > room && scale > 0.7) scale -= 0.03;
  while (measure() > room && sScale > 0.78) sScale -= 0.04;
  if (measure() > room) {
    // still too long: keep the shloka whole and cut the meaning
    const left = room - sLines.length * sSize * 1.6 - GAP;
    const most = Math.max(2, Math.floor(left / (mSize * 1.45)));
    if (mLines.length > most) {
      mLines = mLines.slice(0, most);
      mLines[most - 1] = `${mLines[most - 1].replace(/[\s,;:.।]+$/u, "")}…`;
    }
  }
  const sLineH = sSize * 1.6;
  const mLineH = mSize * 1.45;
  const total = sLines.length * sLineH + GAP + mLines.length * mLineH;
  let y = py + (ph - total) / 2;

  g.shadowColor = "rgba(0,0,0,0.4)";
  g.shadowBlur = 18;
  g.fillStyle = lighten(pal[4], 0.5); // pale gold: clear on every background
  g.font = `600 ${sSize}px ${shlokaFont}`;
  sLines.forEach((l) => {
    g.fillText(l, W / 2, y + sSize * 1.05);
    y += sLineH;
  });

  // ornament: a fine line each side of a small four-point star
  g.shadowBlur = 0;
  const mid = y + GAP / 2;
  const line = g.createLinearGradient(W / 2 - 220, 0, W / 2 + 220, 0);
  line.addColorStop(0, hexA(pal[4], 0));
  line.addColorStop(0.5, hexA(pal[4], 0.85));
  line.addColorStop(1, hexA(pal[4], 0));
  g.fillStyle = line;
  g.fillRect(W / 2 - 220, mid - 1, 180, 2);
  g.fillRect(W / 2 + 40, mid - 1, 180, 2);
  g.fillStyle = pal[4];
  g.beginPath();
  g.moveTo(W / 2, mid - 16);
  g.quadraticCurveTo(W / 2, mid, W / 2 + 16, mid);
  g.quadraticCurveTo(W / 2, mid, W / 2, mid + 16);
  g.quadraticCurveTo(W / 2, mid, W / 2 - 16, mid);
  g.quadraticCurveTo(W / 2, mid, W / 2, mid - 16);
  g.fill();
  y += GAP;

  g.shadowColor = "rgba(0,0,0,0.35)";
  g.shadowBlur = 18;
  g.fillStyle = "#fff";
  g.font = `500 ${mSize}px ${textFont}`;
  mLines.forEach((l) => {
    g.fillText(l, W / 2, y + mSize * 0.95);
    y += mLineH;
  });
  g.shadowBlur = 0;
}

function footer(g, { fonts, labels, verseNoText, site, py, ph }) {
  g.shadowColor = "rgba(20,0,20,0.6)";
  g.shadowBlur = 16;
  g.fillStyle = "#fff";
  g.font = `600 40px ${fonts.ui}`;
  g.fillText(labels.title, W / 2, py + ph + 100);
  g.fillStyle = "rgba(255,255,255,0.8)";
  g.font = `500 32px ${fonts.ui}`;
  g.fillText(`${labels.chapter} ${verseNoText.chapter}  ·  ${labels.verse} ${verseNoText.verse}`, W / 2, py + ph + 150);
  g.fillStyle = "rgba(255,255,255,0.55)";
  g.font = `500 26px ${FONTS.english.ui}`;
  g.fillText(site, W / 2, H - 50);
  g.shadowBlur = 0;
}

export const canvasToFile = (canvas, name) =>
  new Promise((resolve) => canvas.toBlob((blob) => resolve(new File([blob], name, { type: "image/png" })), "image/png"));

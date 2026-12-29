// Far mountains, mist, clouds, the sun's glow, and the verse's mood (its colours).
import { BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial, SRGBColorSpace } from "three";
import { CAM_TILT, yAt } from "./base";

// --- Far mountains, mist and clouds ------------------------------------------------------------------
// One mountain range: a jagged ridge line that sinks into mist at its foot. Colours are worked out
// in paintRange, so they can follow the mood.
export const RANGE_W = 96;
export function makeRange({ z, foot, top, step, seed, peaks }) {
  const baseY = yAt(foot, z);
  const height = (top - foot) / Math.cos(CAM_TILT);
  const xs = [];
  const ys = [];
  for (let x = -RANGE_W / 2; x <= RANGE_W / 2 + 0.01; x += step) {
    const roll = 0.5 + 0.26 * Math.sin(x * 0.21 + seed) + 0.16 * Math.sin(x * 0.53 + seed * 2.3) + 0.08 * Math.sin(x * 1.37 + seed * 4.1);
    const peak = Math.pow(Math.abs(Math.sin(x * 0.29 + seed * 1.7)), 4) * (0.7 + 0.3 * Math.sin(x * 0.07 + seed));
    xs.push(x);
    ys.push(baseY + height * Math.min(1, roll * (1 - peaks) + peak * peaks + roll * peaks * 0.35));
  }
  const pos = [];
  const index = [];
  const n = xs.length;
  for (let i = 0; i < n; i++) pos.push(xs[i], ys[i], z, xs[i], baseY, z, xs[i], baseY - 4, z);
  for (let i = 0; i < n - 1; i++) {
    const a = i * 3;
    const b = (i + 1) * 3;
    index.push(a, a + 1, b, b, a + 1, b + 1, a + 1, a + 2, b + 1, b + 1, a + 2, b + 2);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new Float32BufferAttribute(new Float32Array(pos.length), 3));
  geo.setIndex(index);
  const mesh = new Mesh(geo, new MeshBasicMaterial({ vertexColors: true }));
  // how lit each top point is: slopes facing the sun (to the right) are lighter
  const light = ys.map((y, i) => {
    const slope = ((ys[Math.min(n - 1, i + 1)] - ys[Math.max(0, i - 1)]) / (2 * step)) * -1;
    return 1 + 0.14 * Math.max(-1, Math.min(1, slope));
  });
  return { mesh, ys, baseY, height, light };
}

export function paintRange(range, color, mist, haze) {
  const col = range.mesh.geometry.attributes.color;
  const c = new Color();
  range.ys.forEach((y, i) => {
    const t = (y - range.baseY) / range.height; // 0 at the foot, 1 at the highest peak
    const fog = Math.min(1, haze + 0.75 * Math.pow(1 - t, 2));
    c.copy(color).multiplyScalar(range.light[i]).lerp(mist, fog);
    col.setXYZ(i * 3, c.r, c.g, c.b);
    c.copy(color).lerp(mist, 0.92);
    col.setXYZ(i * 3 + 1, c.r, c.g, c.b);
    col.setXYZ(i * 3 + 2, mist.r, mist.g, mist.b);
  });
  col.needsUpdate = true;
}

// Soft band of mist: clear at the top, thick at the bottom
export function mistTexture() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(0.55, "rgba(255,255,255,0.7)");
  grad.addColorStop(1, "rgba(255,255,255,0.95)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 128);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// A puffy cloud drawn from soft circles
export function cloudTexture(seed) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 112;
  const g = c.getContext("2d");
  const puffs = 6 + (seed % 3);
  for (let i = 0; i < puffs; i++) {
    const x = 40 + (i / (puffs - 1)) * 176 + Math.sin(seed * 5 + i * 2.3) * 10;
    const r = 26 + Math.abs(Math.sin(seed * 3 + i * 1.7)) * 22 * Math.sin((Math.PI * (i + 0.5)) / puffs);
    const y = 78 - r * 0.55;
    const grad = g.createRadialGradient(x, y, r * 0.2, x, y, r);
    grad.addColorStop(0, "rgba(255,255,255,0.95)");
    grad.addColorStop(0.7, "rgba(255,255,255,0.75)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// Soft round glow for the sun (drawn once onto a small canvas)
export function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.22, "rgba(255,255,255,0.9)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.25)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

export const readMood = () => {
  const css = getComputedStyle(document.documentElement);
  const v = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
  return {
    sky: v("--sky-2", "#fcd9a4"),
    horizon: v("--sky-3", "#fbd0b0"),
    sun: v("--sun-mid", "#fde68a"),
    night: Number(v("--stars", "0")) > 0.5,
  };
};

// Far to near. foot/top are screen heights (-1.8 … 1.8) with the camera straight on.
export const RANGES = [
  { z: -15, foot: 0.0, top: 1.45, step: 0.5, seed: 1.3, peaks: 0.75, color: "#8391b8", haze: 0.2 },
  { z: -11.5, foot: 0.0, top: 0.95, step: 0.42, seed: 4.1, peaks: 0.45, color: "#6a86a0", haze: 0.1 },
  { z: -8, foot: 0.0, top: 0.6, step: 0.36, seed: 7.7, peaks: 0.15, color: "#5f8a6c", haze: 0.04 },
];

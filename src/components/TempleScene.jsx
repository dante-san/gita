import React, { useEffect, useRef } from "react";

// An Odisha-style temple (a tall curved tower with a pillared hall in front),
// the sacred wheel on top and a saffron flag that waves in the wind.
// The flag is redrawn each frame from a travelling wave, so it moves like cloth, not like a sticker.

const POLE_X = 64;
const POLE_TOP = 3;
const FLAG_LEN = 44;
const FLAG_H = 16;
const STEPS = 14;

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Builds the flag outline at time t (seconds). The wave grows from the pole to the tip.
const flagPath = (t, inner = 0) => {
  const top = [];
  const bottom = [];
  for (let i = 0; i <= STEPS; i++) {
    const f = i / STEPS;
    const sway = Math.sin(f * 5.2 - t * 5.5) * 2.6 * f + Math.sin(f * 2.3 - t * 3.1) * 1.2 * f;
    // the cloth bunches up a little when the wave folds back
    const x = POLE_X + f * FLAG_LEN - Math.abs(Math.cos(f * 5.2 - t * 5.5)) * 0.9 * f;
    const height = (FLAG_H - inner * 2.2) * (1 - f * 0.92);
    const y0 = POLE_TOP + inner + sway + f * 2.2;
    top.push(`${x.toFixed(2)},${y0.toFixed(2)}`);
    bottom.push(`${x.toFixed(2)},${(y0 + height).toFixed(2)}`);
  }
  return `M${top.join(" L")} L${bottom.reverse().join(" L")} Z`;
};

const TempleScene = ({ className = "" }) => {
  const flagRef = useRef(null);
  const stripeRef = useRef(null);

  useEffect(() => {
    const flag = flagRef.current;
    const stripe = stripeRef.current;
    if (!flag || !stripe) return;
    const draw = (t) => {
      flag.setAttribute("d", flagPath(t));
      stripe.setAttribute("d", flagPath(t, 5));
    };
    if (reducedMotion()) {
      draw(0.6);
      return;
    }
    let id;
    const start = performance.now();
    const frame = (now) => {
      if (!document.hidden) draw((now - start) / 1000);
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <svg viewBox="0 0 120 140" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="stone" x1="0" x2="1">
          <stop offset="0" stopColor="#f7d9a8" />
          <stop offset="0.45" stopColor="#e9b872" />
          <stop offset="1" stopColor="#b9772f" />
        </linearGradient>
        <linearGradient id="stone-dark" x1="0" x2="1">
          <stop offset="0" stopColor="#e3ad66" />
          <stop offset="1" stopColor="#a8682a" />
        </linearGradient>
        <linearGradient id="flag" x1="0" x2="1">
          <stop offset="0" stopColor="#ea580c" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
        <clipPath id="tower">
          <path d="M44 128 L44 112 C44 86 48 62 54 44 L74 44 C80 62 84 86 84 112 L84 128 Z" />
        </clipPath>
      </defs>

      {/* platform */}
      <rect x="4" y="128" width="112" height="5" rx="1" fill="#a8682a" />
      <rect x="0" y="133" width="120" height="5" rx="1" fill="#8a5220" />

      {/* front hall with a stepped pyramid roof */}
      <g>
        <rect x="12" y="108" width="34" height="20" fill="url(#stone-dark)" />
        <path d="M10 108 L48 108 L45 102 L13 102 Z" fill="url(#stone)" />
        <path d="M14 102 L44 102 L41 96 L17 96 Z" fill="url(#stone)" />
        <path d="M18 96 L40 96 L37 90 L21 90 Z" fill="url(#stone)" />
        <path d="M22 90 L36 90 L33.5 85 L24.5 85 Z" fill="url(#stone)" />
        <ellipse cx="29" cy="84" rx="6" ry="1.8" fill="#c9883f" />
        <path d="M27.5 82.5 q1.5 -4 3 0 z" fill="#d97706" />
        <path d="M24 128 v-11 a5 5 0 0 1 10 0 v11 z" fill="#7c2d12" />
      </g>

      {/* main curved tower */}
      <path d="M44 128 L44 112 C44 86 48 62 54 44 L74 44 C80 62 84 86 84 112 L84 128 Z" fill="url(#stone)" />
      <g clipPath="url(#tower)">
        {/* vertical ribs */}
        <path d="M52 128 C52 92 55 66 58 44" stroke="#b9772f" strokeWidth="1.2" fill="none" opacity="0.7" />
        <path d="M64 128 V44" stroke="#c98a40" strokeWidth="3" opacity="0.45" />
        <path d="M76 128 C76 92 73 66 70 44" stroke="#9a5a22" strokeWidth="1.2" fill="none" opacity="0.7" />
        {/* horizontal bands */}
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1="40" x2="88" y1={52 + i * 8.5} y2={52 + i * 8.5} stroke="#a8682a" strokeWidth="0.7" opacity="0.55" />
        ))}
        <rect x="78" y="40" width="10" height="90" fill="#7c3f12" opacity="0.18" />
      </g>
      <path d="M58 128 v-12 a6 6 0 0 1 12 0 v12 z" fill="#7c2d12" />

      {/* ribbed crown stone, pot and wheel */}
      <ellipse cx="64" cy="42" rx="14" ry="4" fill="#c9883f" />
      <ellipse cx="64" cy="40.5" rx="12.5" ry="3" fill="#e9b872" />
      <rect x="60" y="34" width="8" height="5" rx="1" fill="#b9772f" />
      <path d="M59.5 34 q4.5 -9 9 0 z" fill="#d97706" />
      <circle cx="64" cy="22" r="5.2" fill="none" stroke="#b45309" strokeWidth="1.6" />
      <path d="M64 16.8 V27.2 M58.8 22 H69.2 M60.3 18.3 L67.7 25.7 M67.7 18.3 L60.3 25.7" stroke="#b45309" strokeWidth="0.8" />
      <line x1="64" y1="28" x2="64" y2="27" stroke="#b45309" strokeWidth="1.4" />

      {/* pole and flag */}
      <line x1={POLE_X} y1={POLE_TOP - 1} x2={POLE_X} y2="17" stroke="#7c2d12" strokeWidth="1.3" strokeLinecap="round" />
      <path ref={flagRef} d={flagPath(0.6)} fill="url(#flag)" />
      <path ref={stripeRef} d={flagPath(0.6, 5)} fill="#b91c1c" opacity="0.85" />
    </svg>
  );
};

export default TempleScene;

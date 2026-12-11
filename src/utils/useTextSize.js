import { useEffect, useState } from "react";

// Reading text size: three steps, remembered between visits.
const KEY = "gita-text-size";
export const TEXT_SIZES = [1, 1.15, 1.3];

const saved = () => {
  try {
    const n = Number(localStorage.getItem(KEY));
    return TEXT_SIZES.includes(n) ? n : 1;
  } catch {
    return 1;
  }
};

export function useTextSize() {
  const [size, setSize] = useState(saved);

  useEffect(() => {
    document.documentElement.style.setProperty("--scale", String(size));
    try {
      localStorage.setItem(KEY, String(size));
    } catch {
      // private mode etc. – not important
    }
  }, [size]);

  const step = (dir) =>
    setSize((s) => TEXT_SIZES[Math.min(TEXT_SIZES.length - 1, Math.max(0, TEXT_SIZES.indexOf(s) + dir))]);

  return {
    size,
    smaller: () => step(-1),
    larger: () => step(1),
    reset: () => setSize(TEXT_SIZES[0]),
    level: TEXT_SIZES.indexOf(size) + 1,
    canShrink: size > TEXT_SIZES[0],
    canGrow: size < TEXT_SIZES[TEXT_SIZES.length - 1],
  };
}

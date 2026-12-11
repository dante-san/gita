import { useState } from "react";

// "Keep playing": after one verse's recitation, go on to the next. Remembered between visits.
const KEY = "gita-keep-playing";

const saved = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

export function useKeepPlaying() {
  const [on, setOn] = useState(saved);
  const toggle = () => {
    const next = !on;
    setOn(next);
    try {
      localStorage.setItem(KEY, next ? "1" : "0");
    } catch {
      // private mode etc. – not important
    }
    return next;
  };
  return [on, toggle];
}

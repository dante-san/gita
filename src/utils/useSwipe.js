import { useRef } from "react";

// Swipe left / right with a finger. Only a clear sideways swipe counts, so scrolling
// up and down through long text never turns the page by mistake.
const MIN_DISTANCE = 60;
const MAX_TIME = 800;

export function useSwipe({ onLeft, onRight }) {
  const start = useRef(null);

  const onTouchStart = (e) => {
    const touch = e.touches[0];
    // Leave form fields and text being selected alone
    if (e.touches.length !== 1 || e.target.closest?.("input, textarea, select")) {
      start.current = null;
      return;
    }
    start.current = { x: touch.clientX, y: touch.clientY, at: Date.now() };
  };

  const onTouchEnd = (e) => {
    const from = start.current;
    start.current = null;
    if (!from || Date.now() - from.at > MAX_TIME) return;
    if (window.getSelection?.().toString()) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - from.x;
    const dy = touch.clientY - from.y;
    if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) onLeft?.();
    else onRight?.();
  };

  return { onTouchStart, onTouchEnd };
}

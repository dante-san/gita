import { useEffect, useRef } from "react";

// Turning to the next or previous verse like a page.
//  - Phones: the verse card follows your finger. Let go past the middle (or flick) and the page
//    turns; let go early and it springs back.
//  - Computers: the arrow buttons, ← → keys and a two-finger sideways swipe on a trackpad
//    play the same turn.
// Only `transform` and `opacity` change, so it stays smooth on cheap phones. People who ask
// their device for less motion get a plain change of verse.

const TURN_AT = 0.28; // share of the card's width that counts as a turn
const FLICK_SPEED = 0.55; // px per ms
const WHEEL_TURN = 110; // sideways trackpad distance that counts as a turn

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function usePageTurn({ column, onNext, onPrevious }) {
  const handlers = useRef({ onNext, onPrevious });
  useEffect(() => {
    handlers.current = { onNext, onPrevious };
  });
  const busy = useRef(false);

  const card = () => column?.querySelector("article.card");

  // dir 1 = next (card leaves to the left), -1 = previous (leaves to the right)
  const turn = (dir, fromX = 0) => {
    const go = dir > 0 ? handlers.current.onNext : handlers.current.onPrevious;
    if (!go || busy.current) return;
    const el = card();
    if (!el || reducedMotion()) {
      go();
      return;
    }
    busy.current = true;
    const width = el.offsetWidth || 400;
    const out = el.animate(
      [
        { transform: `translateX(${fromX}px) rotate(${fromX * 0.015}deg)`, opacity: 1 },
        { transform: `translateX(${-dir * width * 0.55}px) rotate(${-dir * 4}deg)`, opacity: 0 },
      ],
      { duration: 200, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
    );
    // Go on when the animation ends, or after its length if the browser holds it back
    // (for example in a background tab)
    Promise.race([out.finished.catch(() => {}), new Promise((r) => setTimeout(r, 260))])
      .then(() => {
        busy.current = false;
        go();
        // If the next verse is slow to arrive, show the old one again rather than an empty space
        setTimeout(() => {
          if (el.isConnected) out.cancel();
        }, 1200);
      });
  };

  // Finger dragging (touch and pen only; a mouse uses the buttons)
  useEffect(() => {
    if (!column) return;
    let drag = null;

    const down = (e) => {
      if (e.pointerType === "mouse" || busy.current) return;
      if (e.target.closest?.("input, textarea, select, button, a, [role='tab']")) return;
      const el = card();
      if (!el) return;
      drag = { x: e.clientX, y: e.clientY, at: performance.now(), el, dx: 0, moving: false };
    };

    const move = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moving) {
        // Up-and-down means scrolling: leave it alone
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          drag = null;
          return;
        }
        if (Math.abs(dx) < 10) return;
        drag.moving = true;
        drag.el.getAnimations().forEach((a) => a.cancel());
      }
      // Harder to pull where there is no page to turn to
      const allowed = dx < 0 ? handlers.current.onNext : handlers.current.onPrevious;
      drag.dx = allowed ? dx : dx * 0.25;
      if (!reducedMotion()) {
        drag.el.style.transform = `translateX(${drag.dx}px) rotate(${drag.dx * 0.015}deg)`;
        drag.el.style.opacity = String(1 - Math.min(0.5, Math.abs(drag.dx) / (drag.el.offsetWidth * 1.4)));
      }
    };

    const up = () => {
      if (!drag) return;
      const { el, dx, at, moving } = drag;
      drag = null;
      if (!moving) return;
      const speed = Math.abs(dx) / Math.max(1, performance.now() - at);
      const dir = dx < 0 ? 1 : -1;
      const allowed = dir > 0 ? handlers.current.onNext : handlers.current.onPrevious;
      const passed = Math.abs(dx) > el.offsetWidth * TURN_AT || speed > FLICK_SPEED;
      el.style.transform = "";
      el.style.opacity = "";
      if (passed && allowed) {
        turn(dir, dx);
      } else if (!reducedMotion() && dx) {
        // Spring back with a small overshoot
        el.animate(
          [{ transform: `translateX(${dx}px) rotate(${dx * 0.015}deg)` }, { transform: "translateX(0) rotate(0)" }],
          { duration: 380, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
        );
      }
    };

    column.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      column.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    // card() and turn() read refs only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [column]);

  // Two-finger sideways swipe on a laptop trackpad
  useEffect(() => {
    if (!column) return;
    let sum = 0;
    let resetTimer;
    let lockedUntil = 0;
    const wheel = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      if (performance.now() < lockedUntil) return;
      sum += e.deltaX;
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => (sum = 0), 200);
      if (Math.abs(sum) >= WHEEL_TURN) {
        turn(sum > 0 ? 1 : -1);
        sum = 0;
        lockedUntil = performance.now() + 700; // one swipe, one page
      }
    };
    column.addEventListener("wheel", wheel, { passive: true });
    return () => {
      column.removeEventListener("wheel", wheel);
      clearTimeout(resetTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [column]);

  return { turn };
}

import React, { useEffect, useRef } from "react";
import { createVrindavan } from "../three/vrindavan";

// The 3D Vrindavan behind the header. Loaded only after the page is up, and only on devices
// that can draw it comfortably (see canShow3D in Header). Calls onReady once the first picture
// is drawn, so the plain drawn temple can fade out underneath.
const Vrindavan = ({ templeRef, onReady }) => {
  const canvasRef = useRef(null);
  const readyRef = useRef(onReady);
  useEffect(() => {
    readyRef.current = onReady;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const header = canvas?.parentElement;
    if (!canvas || !header) return;

    let world;
    try {
      world = createVrindavan(canvas, { animate: true });
    } catch (err) {
      console.warn("3D scene not available", err);
      return;
    }

    // Keep the 3D temple where the drawn one stands, and fill the header's size
    const fit = () => {
      const box = header.getBoundingClientRect();
      world.resize(box.width, box.height);
      const spot = templeRef.current?.getBoundingClientRect();
      if (spot && box.width) world.setTempleAt((spot.left + spot.width / 2 - box.left) / box.width);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(header);
    readyRef.current?.();

    // The sun follows the mouse anywhere on the page, or a finger moving on the header
    const onMove = (e) => {
      if (e.pointerType !== "mouse" && !header.contains(e.target)) return;
      const box = header.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width;
      const y = 1 - Math.min(1, Math.max(0, (e.clientY - box.top) / Math.max(box.height, 1)));
      world.setSun(x, 0.3 + y * 0.7);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // Follow the verse's mood; the CSS colours fade over about a second, so follow them a few times
    let fade;
    const mo = new MutationObserver(() => {
      clearInterval(fade);
      let n = 0;
      fade = setInterval(() => {
        world.setMood();
        if (++n > 13) clearInterval(fade);
      }, 100);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mood"] });
    world.setMood();

    // No drawing while the header is off screen
    const io = new IntersectionObserver(([e]) => world.setVisible(e.isIntersecting));
    io.observe(canvas);

    return () => {
      ro.disconnect();
      mo.disconnect();
      io.disconnect();
      clearInterval(fade);
      window.removeEventListener("pointermove", onMove);
      world.dispose();
    };
  }, [templeRef]);

  return <canvas ref={canvasRef} aria-hidden="true" className="vrindavan pointer-events-none absolute inset-0 size-full" />;
};

export default Vrindavan;

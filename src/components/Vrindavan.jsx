import React, { useEffect, useRef } from "react";
import { createVrindavan } from "../three/vrindavan";

// The 3D Vrindavan behind the header. Loaded only after the page is up, and only on devices
// that can draw it comfortably (see canShow3D in Header). If 3D fails to start, calls onFail
// so the header shows the drawn temple instead.
// Phones and older computers get the lighter version of the scene
const liteDevice = () => {
  const touch = window.matchMedia?.("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 8;
  return touch || cores <= 4 || memory <= 4;
};

const Vrindavan = ({ templeRef, onFail }) => {
  const canvasRef = useRef(null);
  const failRef = useRef(onFail);
  useEffect(() => {
    failRef.current = onFail;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const header = canvas?.parentElement;
    if (!canvas || !header) return;

    let world;
    try {
      // ?scene=keep (for testing): full scene, no speed check
      const keep = new URLSearchParams(window.location.search).get("scene") === "keep";
      world = createVrindavan(canvas, { animate: true, lite: !keep && liteDevice(), onSlow: keep ? undefined : () => failRef.current?.() });
    } catch (err) {
      console.warn("3D scene not available", err);
      failRef.current?.();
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

    // The sun leans a little towards the mouse (anywhere on the page) or a finger on the header
    const onMove = (e) => {
      if (e.pointerType !== "mouse" && !header.contains(e.target)) return;
      world.setSun(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    // full speed again when someone is using the page (it slows down when left alone)
    const poke = () => world.poke();
    const busy = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"];
    busy.forEach((ev) => window.addEventListener(ev, poke, { passive: true, capture: true }));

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
      busy.forEach((ev) => window.removeEventListener(ev, poke, { capture: true }));
      world.dispose();
    };
  }, [templeRef]);

  return <canvas ref={canvasRef} aria-hidden="true" className="vrindavan pointer-events-none absolute inset-0 size-full" />;
};

export default Vrindavan;

import React, { useEffect, useRef } from "react";
import { createVrindavan } from "../three/vrindavan";
import { journeyOf } from "../constants/gitaData";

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

const Vrindavan = ({ templeRef, onFail, chapter, verse }) => {
  const canvasRef = useRef(null);
  const worldRef = useRef(null);
  // the boat on the river: how far the reader is through the Gita
  const journey = journeyOf(chapter, verse);
  const journeyRef = useRef(journey);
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
    worldRef.current = world;
    world.setJourney(journeyRef.current);

    // Keep the 3D temple where the drawn one stands, and fill the header's size. Each new size lays
    // the whole scene out again, so when the window is resized, zoomed or turned, wait until the
    // size has settled and do it once.
    let fitted = "";
    const fit = () => {
      const box = header.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const spot = templeRef.current?.getBoundingClientRect();
      const templeAt = spot ? (spot.left + spot.width / 2 - box.left) / box.width : undefined;
      const now = [box.width, box.height, templeAt, window.devicePixelRatio].join();
      if (now === fitted) return;
      fitted = now;
      world.resize(box.width, box.height, templeAt);
    };
    fit();
    let settle;
    const ro = new ResizeObserver(() => {
      clearTimeout(settle);
      settle = setTimeout(fit, 150);
    });
    ro.observe(header);

    // The sun leans a little towards the mouse (anywhere on the page) or a finger on the header
    const onMove = (e) => {
      if (e.pointerType !== "mouse" && !header.contains(e.target)) return;
      world.setSun(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight);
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

    // No drawing while the header is off screen, or covered by read mode
    let onScreen = true;
    let covered = false;
    const show = () => world.setVisible(onScreen && !covered);
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      show();
    });
    io.observe(canvas);
    const onReadMode = (e) => {
      covered = Boolean(e.detail);
      show();
    };
    window.addEventListener("gita:readmode", onReadMode);

    return () => {
      ro.disconnect();
      clearTimeout(settle);
      mo.disconnect();
      io.disconnect();
      window.removeEventListener("gita:readmode", onReadMode);
      clearInterval(fade);
      window.removeEventListener("pointermove", onMove);
      world.dispose();
      worldRef.current = null;
    };
  }, [templeRef]);

  useEffect(() => {
    journeyRef.current = journey;
    worldRef.current?.setJourney(journey);
  }, [journey]);

  // object-cover: while a new size settles, the picture is cropped rather than squashed
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="vrindavan pointer-events-none absolute inset-0 size-full object-cover object-left-bottom"
    />
  );
};

export default Vrindavan;

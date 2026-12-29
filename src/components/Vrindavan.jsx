import React, { useEffect, useRef, useState } from "react";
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
  const [ready, setReady] = useState(false);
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

    // Where the header is and where the drawn temple would stand (0–1 across it)
    const measure = () => {
      const box = header.getBoundingClientRect();
      const spot = templeRef.current?.getBoundingClientRect();
      return { width: box.width, height: box.height, templeAt: spot && box.width ? (spot.left + spot.width / 2 - box.left) / box.width : undefined };
    };

    // Building takes a moment and is done in small steps, so the scene arrives later
    let world;
    const building = new AbortController();
    // ?scene=keep (for testing): full scene, no speed check
    const keep = new URLSearchParams(window.location.search).get("scene") === "keep";
    let size = measure();
    createVrindavan(canvas, { ...size, lite: !keep && liteDevice(), onSlow: keep ? undefined : () => failRef.current?.(), signal: building.signal }).then(
      (made) => {
        world = made;
        worldRef.current = made;
        made.setJourney(journeyRef.current);
        made.setMood();
        fit();
        show();
        setReady(true);
      },
      (err) => {
        if (building.signal.aborted) return;
        console.warn("3D scene not available", err);
        failRef.current?.();
      },
    );

    // Keep the 3D temple where the drawn one stands, and fill the header's size. Each new size lays
    // the whole scene out again, so when the window is resized, zoomed or turned, wait until the
    // size has settled and do it once.
    const key = (m) => [m.width, m.height, m.templeAt, window.devicePixelRatio].join();
    let fitted = key(size);
    const fit = () => {
      size = measure();
      if (!world || !size.width || !size.height || key(size) === fitted) return;
      fitted = key(size);
      world.resize(size.width, size.height, size.templeAt);
    };
    let settle;
    const ro = new ResizeObserver(() => {
      clearTimeout(settle);
      settle = setTimeout(fit, 150);
    });
    ro.observe(header);

    // The sun leans a little towards the mouse (anywhere on the page) or a finger on the header
    const onMove = (e) => {
      if (e.pointerType !== "mouse" && !header.contains(e.target)) return;
      world?.setSun(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight);
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // Follow the verse's mood; the CSS colours fade over about a second, so follow them a few times
    let fade;
    const mo = new MutationObserver(() => {
      clearInterval(fade);
      let n = 0;
      fade = setInterval(() => {
        world?.setMood();
        if (++n > 13) clearInterval(fade);
      }, 100);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mood"] });

    // No drawing while the header is off screen, or covered by read mode
    let onScreen = true;
    let covered = false;
    const show = () => world?.setVisible(onScreen && !covered);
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
      building.abort();
      world?.dispose();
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
      style={ready ? undefined : { opacity: 0 }}
      className={`${ready ? "vrindavan " : ""}pointer-events-none absolute inset-0 size-full object-cover object-left-bottom`}
    />
  );
};

export default Vrindavan;

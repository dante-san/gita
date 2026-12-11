import { useEffect, useRef, useState } from "react";

// One audio player for the whole app. Phones (iPhones most of all) only let a page start
// sound without a tap on a player that has already been started by a tap, so reusing the
// same one is what lets "keep playing" move on to the next verse by itself.
let shared = null;
const getPlayer = () => {
  if (!shared) {
    shared = new Audio();
    shared.preload = "none";
  }
  return shared;
};

/**
 * Audio for one verse. The component using it is keyed by verse (not by language),
 * so switching language keeps the same player:
 *  - same recording (today all languages share the Sanskrit chant) -> keeps playing, nothing changes
 *  - a different recording -> loads it, jumps to the same second, and keeps playing if it was playing
 *
 * autoStart: start playing as soon as the verse appears (used by "keep playing").
 * onEnded: called when the recitation finishes.
 */
export function useVerseAudio(src, { autoStart = false, onAutoStarted, onEnded } = {}) {
  const audioRef = useRef(null);
  const [status, setStatus] = useState(autoStart ? "loading" : "idle"); // idle | loading | playing | error
  const [time, setTime] = useState({ current: 0, duration: 0 });
  const onEndedRef = useRef(onEnded);

  useEffect(() => {
    onEndedRef.current = onEnded;
  });

  useEffect(() => {
    const audio = getPlayer();
    const tick = () => setTime({ current: audio.currentTime, duration: Number.isFinite(audio.duration) ? audio.duration : 0 });
    const handlers = {
      playing: () => setStatus("playing"),
      waiting: () => setStatus("loading"),
      pause: () => setStatus((s) => (s === "error" ? s : "idle")),
      ended: () => {
        setStatus("idle");
        setTime((t) => ({ ...t, current: 0 }));
        onEndedRef.current?.();
      },
      error: () => {
        if (audio.getAttribute("src")) setStatus("error");
      },
      timeupdate: tick,
      loadedmetadata: tick,
      durationchange: tick,
    };
    for (const [event, fn] of Object.entries(handlers)) audio.addEventListener(event, fn);
    audioRef.current = audio;

    return () => {
      for (const [event, fn] of Object.entries(handlers)) audio.removeEventListener(event, fn);
      audio.pause();
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !src) return;

    if (audio.getAttribute("src") !== src) {
      // A new verse starts from the beginning; a language switch on the same verse keeps its place
      const sameVerse = audio.dataset.owner === "current";
      const at = sameVerse ? audio.currentTime : 0;
      const wasPlaying = sameVerse && !audio.paused;
      audio.src = src;
      if (at > 0) {
        audio.addEventListener(
          "loadedmetadata",
          () => {
            audio.currentTime = Math.min(at, audio.duration || at);
          },
          { once: true },
        );
      }
      if (wasPlaying) audio.play().catch(() => setStatus("error"));
    } else if (audio.dataset.owner !== "current") {
      audio.currentTime = 0;
    }
    audio.dataset.owner = "current";
  }, [src]);

  // Played without a tap: the browser may refuse, in which case the button just waits for one
  useEffect(() => {
    if (!autoStart) return;
    const audio = audioRef.current;
    if (!audio) return;
    audio.play().catch(() => setStatus("idle"));
    onAutoStarted?.();
    // Only when the verse first appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  // The next card takes the player over from a clean start
  useEffect(() => () => {
    if (shared) shared.dataset.owner = "";
  }, []);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    setStatus("loading");
    audio.play().catch(() => setStatus("error"));
  };

  const progress = time.duration > 0 ? Math.min(1, time.current / time.duration) : 0;
  return { status, current: time.current, duration: time.duration, progress, toggle, audioRef };
}

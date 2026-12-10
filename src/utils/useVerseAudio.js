import { useEffect, useRef, useState } from "react";

/**
 * One audio player per verse. The component using it is keyed by verse (not by language),
 * so switching language keeps the same player:
 *  - same recording (today all languages share the Sanskrit chant) -> keeps playing, nothing changes
 *  - a different recording -> loads it, jumps to the same second, and keeps playing if it was playing
 */
export function useVerseAudio(src) {
  const audioRef = useRef(null);
  const [status, setStatus] = useState("idle"); // idle | loading | playing | error
  const [time, setTime] = useState({ current: 0, duration: 0 });

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "none";
    const on = (event, fn) => audio.addEventListener(event, fn);
    const tick = () => setTime({ current: audio.currentTime, duration: Number.isFinite(audio.duration) ? audio.duration : 0 });

    on("playing", () => setStatus("playing"));
    on("waiting", () => setStatus("loading"));
    on("pause", () => setStatus((s) => (s === "error" ? s : "idle")));
    on("ended", () => {
      setStatus("idle");
      setTime((t) => ({ ...t, current: 0 }));
    });
    on("error", () => setStatus("error"));
    on("timeupdate", tick);
    on("loadedmetadata", tick);
    on("durationchange", tick);

    audioRef.current = audio;
    return () => {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !src || audio.getAttribute("src") === src) return;

    const hadSource = audio.hasAttribute("src");
    const at = audio.currentTime;
    const wasPlaying = !audio.paused;

    audio.src = src;
    if (hadSource && at > 0) {
      audio.addEventListener(
        "loadedmetadata",
        () => {
          audio.currentTime = Math.min(at, audio.duration || at);
        },
        { once: true },
      );
    }
    if (wasPlaying) audio.play().catch(() => setStatus("error"));
  }, [src]);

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

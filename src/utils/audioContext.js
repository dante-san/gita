// One audio context for the page, made during a tap (phones only allow sound to start that way).
// Kept tiny so the read mode button can call it without loading the music code.
let liveContext = null;
export const unlockAudio = () => {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  liveContext ??= new Ctx();
  if (liveContext.state === "suspended") liveContext.resume();
  return liveContext;
};

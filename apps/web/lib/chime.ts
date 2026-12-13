import { soundEnabled } from "@/lib/preferences";

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined" || !window.AudioContext) return null;
  try {
    audioContext ??= new window.AudioContext();
    return audioContext;
  } catch (error) {
    console.warn("Could not initialize success audio", error);
    return null;
  }
}

function resume(context: AudioContext) {
  void context.resume().catch((error: unknown) => {
    console.warn("Could not resume success audio", error);
  });
}

export function prepareSuccessChime() {
  if (!soundEnabled()) return;
  const context = getAudioContext();
  if (context) resume(context);
}

export function playSuccessChime() {
  if (!soundEnabled()) return;
  const context = getAudioContext();
  if (!context || context.state === "closed") return;

  try {
    if (context.state === "suspended") resume(context);
    const start = context.currentTime;
    [1046.5, 1318.5].forEach((frequency, index) => {
      const time = start + index * 0.15;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.12, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.3);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(time);
      oscillator.stop(time + 0.32);
    });
  } catch (error) {
    console.warn("Could not play success audio", error);
  }
}

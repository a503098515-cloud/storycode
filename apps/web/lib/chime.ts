// A short two-note "success" chime made with Web Audio, so there is no audio
// file. It only ever plays right after the player pressed a button, and it
// always accompanies a text announcement, never replaces one.
// Behavior: docs/specs/accessibility/display-preferences.md
import { soundEnabled } from "@/lib/preferences";

let context: AudioContext | null = null;

export function playSuccessChime() {
  if (!soundEnabled()) return;
  try {
    const AudioCtx =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    context ??= new AudioCtx();
    const ctx = context;
    void ctx.resume?.();
    const start = ctx.currentTime;
    // C6 then E6: rising, short, moderate volume. Under half a second.
    [1046.5, 1318.5].forEach((frequency, i) => {
      const t = start + i * 0.15;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.15, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  } catch {
    // Audio blocked or unsupported: the text announcement still carries it.
  }
}

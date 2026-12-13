// Browser-local accessibility preferences. They do not require an account.
export const READABLE_FONT_KEY = "storycode.readableFont";
export const SOUND_KEY = "storycode.soundEffects";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The preference still applies for this page view.
  }
}

export function readableFontEnabled(): boolean {
  return read(READABLE_FONT_KEY) === "on";
}

export function setReadableFont(enabled: boolean) {
  write(READABLE_FONT_KEY, enabled ? "on" : "off");
  applyReadableFont(enabled);
}

export function applyReadableFont(enabled: boolean) {
  if (typeof document === "undefined") return;
  if (enabled) document.documentElement.dataset.font = "readable";
  else delete document.documentElement.dataset.font;
}

export function soundEnabled(): boolean {
  return read(SOUND_KEY) !== "off";
}

export function setSound(enabled: boolean) {
  write(SOUND_KEY, enabled ? "on" : "off");
}

export const APPLY_FONT_BEFORE_PAINT = `try {
  if (localStorage.getItem("${READABLE_FONT_KEY}") === "on") {
    document.documentElement.dataset.font = "readable";
  }
} catch {
  // Browser storage may be unavailable.
}`;

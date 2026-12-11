// Display preferences that belong to this device, not the account: the
// readable font and sound effects. Stored in localStorage, which can be
// blocked (private mode), so every read and write tolerates failure.
// Behavior: docs/specs/accessibility/display-preferences.md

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
    // Blocked storage: the setting still applies to this page view.
  }
}

/** Off unless the player turned it on. */
export function readableFontEnabled(): boolean {
  return read(READABLE_FONT_KEY) === "on";
}

export function setReadableFont(on: boolean) {
  write(READABLE_FONT_KEY, on ? "on" : "off");
  applyReadableFont(on);
}

export function applyReadableFont(on: boolean) {
  if (on) document.documentElement.dataset.font = "readable";
  else delete document.documentElement.dataset.font;
}

/** On unless the player turned it off. */
export function soundEnabled(): boolean {
  return read(SOUND_KEY) !== "off";
}

export function setSound(on: boolean) {
  write(SOUND_KEY, on ? "on" : "off");
}

/**
 * Runs in <head> before the first paint, so a saved readable font never
 * flashes the storybook font first. Kept tiny and dependency-free.
 */
export const APPLY_FONT_BEFORE_PAINT = `try{if(localStorage.getItem(${JSON.stringify(
  READABLE_FONT_KEY,
)})==="on")document.documentElement.dataset.font="readable"}catch(e){}`;

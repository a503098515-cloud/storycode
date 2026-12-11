"use client";

// The "Display" bar at the top of every page: Readable font and Sound
// effects switches. Behavior: docs/specs/accessibility/display-preferences.md
import { useEffect, useState } from "react";
import { readableFontEnabled, setReadableFont, setSound, soundEnabled } from "@/lib/preferences";

export function DisplaySettings() {
  // Server render uses the defaults; the saved values load after mount. The
  // font itself is already applied by the inline script in <head>.
  const [readable, setReadable] = useState(false);
  const [sound, setSoundState] = useState(true);

  useEffect(() => {
    setReadable(readableFontEnabled());
    setSoundState(soundEnabled());
  }, []);

  return (
    <div role="group" aria-label="Display settings" className="mb-6 flex flex-wrap justify-end gap-4 text-sm">
      <Switch
        label="Readable font"
        checked={readable}
        onChange={(on) => {
          setReadable(on);
          setReadableFont(on);
        }}
      />
      <Switch
        label="Sound effects"
        checked={sound}
        onChange={(on) => {
          setSoundState(on);
          setSound(on);
        }}
      />
    </div>
  );
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 rounded-full px-1 py-0.5 text-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
    >
      <span
        aria-hidden="true"
        className={`relative inline-block h-5 w-9 rounded-full transition-colors ${checked ? "bg-indigo-600" : "bg-neutral-300"}`}
      >
        <span
          className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-4" : "translate-x-0.5"}`}
        />
      </span>
      {label}
      <span aria-hidden="true" className="text-xs text-neutral-500">
        {checked ? "On" : "Off"}
      </span>
    </button>
  );
}

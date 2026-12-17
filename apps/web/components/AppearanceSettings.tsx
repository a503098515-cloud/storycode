"use client";

import { useEffect, useState } from "react";
import {
  applyReadableFont,
  readableFontEnabled,
  setReadableFont,
  setSound,
  soundEnabled,
} from "@/lib/preferences";

type Theme = "light" | "dark";
type FontSize = "small" | "medium" | "large";
type LineSpacing = "compact" | "standard" | "relaxed";

const THEME_STORAGE_KEY = "storycode.appearance.theme";
const FONT_SIZE_STORAGE_KEY = "storycode.appearance.fontSize";
const LINE_SPACING_STORAGE_KEY = "storycode.appearance.lineSpacing";
const HIGH_CONTRAST_STORAGE_KEY = "storycode.appearance.highContrast";
const FONT_SIZE_PIXELS: Record<FontSize, number> = {
  small: 14,
  medium: 16,
  large: 18,
};
const LINE_HEIGHTS: Record<LineSpacing, number> = {
  compact: 1.35,
  standard: 1.5,
  relaxed: 1.8,
};
const DEFAULT_FONT_SIZE: FontSize = "medium";
const DEFAULT_LINE_SPACING: LineSpacing = "standard";

export function AppearanceSettings() {
  const [theme, setTheme] = useState<Theme>("light");
  const [fontSize, setFontSize] = useState(DEFAULT_FONT_SIZE);
  const [lineSpacing, setLineSpacing] = useState<LineSpacing>(DEFAULT_LINE_SPACING);
  const [highContrast, setHighContrast] = useState(false);
  const [readableFont, setReadableFontState] = useState(false);
  const [soundEffects, setSoundEffects] = useState(true);

  useEffect(() => {
    try {
      const savedReadableFont = readableFontEnabled();
      setReadableFontState(savedReadableFont);
      applyReadableFont(savedReadableFont);
      setSoundEffects(soundEnabled());

      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
        document.documentElement.dataset.theme = savedTheme;
      }

      const savedFontSize = window.localStorage.getItem(FONT_SIZE_STORAGE_KEY);
      if (isFontSize(savedFontSize)) {
        setFontSize(savedFontSize);
        applyFontSize(savedFontSize);
      }

      const savedLineSpacing = window.localStorage.getItem(LINE_SPACING_STORAGE_KEY);
      if (isLineSpacing(savedLineSpacing)) {
        setLineSpacing(savedLineSpacing);
        applyLineSpacing(savedLineSpacing);
      }

      if (window.localStorage.getItem(HIGH_CONTRAST_STORAGE_KEY) === "true") {
        setHighContrast(true);
        document.documentElement.dataset.contrast = "high";
      }
    } catch {
      // Preferences remain usable for this page when browser storage is unavailable.
    }
  }, []);

  function handleThemeChange(value: string) {
    const nextTheme: Theme = value === "dark" ? "dark" : "light";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // The preference still applies until the page is closed.
    }
  }

  function handleFontSizeChange(value: string) {
    if (!isFontSize(value)) return;
    const nextFontSize = value;
    setFontSize(nextFontSize);
    applyFontSize(nextFontSize);
    try {
      window.localStorage.setItem(FONT_SIZE_STORAGE_KEY, nextFontSize);
    } catch {
      // The preference still applies until the page is closed.
    }
  }

  function handleLineSpacingChange(value: string) {
    if (!isLineSpacing(value)) return;
    setLineSpacing(value);
    applyLineSpacing(value);
    try {
      window.localStorage.setItem(LINE_SPACING_STORAGE_KEY, value);
    } catch {
      // The preference still applies until the page is closed.
    }
  }

  function handleHighContrastChange(enabled: boolean) {
    setHighContrast(enabled);
    if (enabled) {
      document.documentElement.dataset.contrast = "high";
    } else {
      delete document.documentElement.dataset.contrast;
    }
    try {
      window.localStorage.setItem(HIGH_CONTRAST_STORAGE_KEY, String(enabled));
    } catch {
      // The preference still applies until the page is closed.
    }
  }

  return (
    <details className="relative z-50 text-right text-sm">
      <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-2 font-medium text-neutral-700 shadow-sm hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
        Appearance
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none">
          <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </summary>
      <div className="absolute right-0 mt-2 w-64 rounded-lg border border-neutral-200 bg-white p-4 text-left shadow-lg">
        <label
          htmlFor="appearance-theme"
          className="block text-xs font-semibold uppercase tracking-wide text-neutral-600"
        >
          Color theme
        </label>
        <select
          id="appearance-theme"
          value={theme}
          onChange={(event) => handleThemeChange(event.currentTarget.value)}
          className="mt-1 min-h-10 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-800"
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>

        <label
          htmlFor="appearance-font-size"
          className="mt-4 block text-xs font-semibold uppercase tracking-wide text-neutral-600"
        >
          Font size
        </label>
        <select
          id="appearance-font-size"
          value={fontSize}
          onChange={(event) => handleFontSizeChange(event.currentTarget.value)}
          className="mt-1 min-h-10 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-800"
        >
          <option value="small">Small</option>
          <option value="medium">Medium</option>
          <option value="large">Large</option>
        </select>

        <label className="mt-4 flex cursor-pointer items-center justify-between gap-3">
          <span>
            <span className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Readable font
            </span>
            <span className="mt-1 block text-xs text-neutral-500">
              Atkinson Hyperlegible
            </span>
          </span>
          <input
            type="checkbox"
            checked={readableFont}
            onChange={(event) => {
              const enabled = event.currentTarget.checked;
              setReadableFontState(enabled);
              setReadableFont(enabled);
            }}
            className="size-4 shrink-0 accent-indigo-700"
          />
        </label>

        <label className="mt-4 flex cursor-pointer items-center justify-between gap-3">
          <span>
            <span className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
              Success sound
            </span>
            <span className="mt-1 block text-xs text-neutral-500">
              Play a chime when all tests pass
            </span>
          </span>
          <input
            type="checkbox"
            checked={soundEffects}
            onChange={(event) => {
              const enabled = event.currentTarget.checked;
              setSoundEffects(enabled);
              setSound(enabled);
            }}
            className="size-4 shrink-0 accent-indigo-700"
          />
        </label>

        <label
          htmlFor="appearance-line-spacing"
          className="mt-4 block text-xs font-semibold uppercase tracking-wide text-neutral-600"
        >
          Line spacing
        </label>
        <select
          id="appearance-line-spacing"
          value={lineSpacing}
          onChange={(event) => handleLineSpacingChange(event.currentTarget.value)}
          className="mt-1 min-h-10 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm text-neutral-800"
        >
          <option value="compact">Compact</option>
          <option value="standard">Standard</option>
          <option value="relaxed">Relaxed</option>
        </select>

        <label className="mt-4 flex cursor-pointer items-center justify-between gap-3">
          <span>
            <span className="block text-xs font-semibold uppercase tracking-wide text-neutral-600">
              High contrast
            </span>
            <span className="mt-1 block text-xs text-neutral-500">
              Stronger colors and focus outlines
            </span>
          </span>
          <input
            type="checkbox"
            checked={highContrast}
            onChange={(event) => handleHighContrastChange(event.currentTarget.checked)}
            className="size-4 shrink-0 accent-indigo-700"
          />
        </label>
        <p className="mt-2 text-xs text-neutral-500">Saved in this browser.</p>
      </div>
    </details>
  );
}

function isFontSize(value: string | null): value is FontSize {
  return value === "small" || value === "medium" || value === "large";
}

function applyFontSize(fontSize: FontSize) {
  document.documentElement.style.fontSize = `${FONT_SIZE_PIXELS[fontSize]}px`;
}

function isLineSpacing(value: string | null): value is LineSpacing {
  return value === "compact" || value === "standard" || value === "relaxed";
}

function applyLineSpacing(lineSpacing: LineSpacing) {
  document.documentElement.style.setProperty(
    "--app-line-height",
    String(LINE_HEIGHTS[lineSpacing]),
  );
}

// The languages a player can write challenges in. Python is the default.
// See docs/specs/levels/coding-challenge.md and ADR-0015.
import { z } from "zod";

export const LANGUAGES = ["python", "javascript"] as const;
export const Language = z.enum(LANGUAGES);
export type Language = z.infer<typeof Language>;
export const DEFAULT_LANGUAGE: Language = "python";

export const LANGUAGE_LABELS: Record<Language, string> = {
  python: "Python",
  javascript: "JavaScript",
};

export const SetLanguage = z.object({ language: Language });
export type SetLanguageInput = z.infer<typeof SetLanguage>;

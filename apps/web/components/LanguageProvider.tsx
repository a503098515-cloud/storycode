"use client";

// The player's challenge language, shared by the header picker and every
// stage's editor. Saved on the account with PUT /api/language; the choice
// applies at once and is rolled back if the save fails.
// Behavior: docs/specs/levels/coding-challenge.md
import { createContext, useCallback, useContext, useState } from "react";
import { DEFAULT_LANGUAGE, type Language } from "@project/domain/challenge";

interface LanguageState {
  language: Language;
  setLanguage: (next: Language) => void;
  saveError: string | null;
}

const LanguageContext = createContext<LanguageState>({
  language: DEFAULT_LANGUAGE,
  setLanguage: () => {},
  saveError: null,
});

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageProvider({ initial, children }: { initial: Language; children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>(initial);
  const [saveError, setSaveError] = useState<string | null>(null);

  const setLanguage = useCallback(
    (next: Language) => {
      const previous = language;
      setLanguageState(next);
      setSaveError(null);
      fetch("/api/language", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: next }),
      })
        .then((res) => {
          if (!res.ok) throw new Error();
        })
        .catch(() => {
          setLanguageState(previous);
          setSaveError("Couldn't save your language. Check your connection and try again.");
        });
    },
    [language],
  );

  return <LanguageContext.Provider value={{ language, setLanguage, saveError }}>{children}</LanguageContext.Provider>;
}

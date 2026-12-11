"use client";

// The Language radio group in the page header. A native radio group: Tab
// reaches it, arrow keys move between options, and the choice applies to
// every stage's editor. Behavior: docs/specs/levels/coding-challenge.md
import { LANGUAGES, LANGUAGE_LABELS } from "@project/domain/challenge";
import { useLanguage } from "@/components/LanguageProvider";

export function LanguagePicker() {
  const { language, setLanguage, saveError } = useLanguage();

  return (
    <fieldset className="flex items-center gap-2">
      <legend className="sr-only">Language</legend>
      <span aria-hidden="true" className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
        Language
      </span>
      <div className="inline-flex rounded-lg border border-neutral-300 bg-white p-0.5">
        {LANGUAGES.map((option) => (
          <label
            key={option}
            className="cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium text-neutral-700 has-[:checked]:bg-indigo-600 has-[:checked]:text-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-indigo-600"
          >
            <input
              type="radio"
              name="challenge-language"
              value={option}
              checked={language === option}
              onChange={() => setLanguage(option)}
              className="sr-only"
            />
            {LANGUAGE_LABELS[option]}
          </label>
        ))}
      </div>
      <p role="status" className="text-xs text-red-700">
        {saveError}
      </p>
    </fieldset>
  );
}

"use client";

// Code editor, Run tests and Submit for one stage, in the player's chosen
// language. Submit runs the tests first to compute isPassed; a passing
// submission saves progress and announces what it unlocked.
// Behavior: docs/specs/levels/coding-challenge.md, docs/specs/levels/stages.md
import { useEffect, useMemo, useState } from "react";
import {
  ChallengeTests,
  LANGUAGE_LABELS,
  StarterCode,
  functionNameFor,
  starterCodeFor,
  type ChallengeTestsInput,
  type Language,
  type RunResult,
} from "@project/domain/challenge";
import type { SubmissionProgress } from "@project/domain";
import { CodeEditor } from "@/components/CodeEditor";
import { useLanguage } from "@/components/LanguageProvider";
import { TestResults } from "@/components/TestResults";
import { preloadPython, runTests, type RunPhase } from "@/lib/run-in-worker";
import { playSuccessChime } from "@/lib/chime";

type FormStatus = "idle" | "running" | "submitting" | "error";
type AssistStatus = "idle" | "loading" | "error";

const MAX_CODE_LENGTH = 10000;

interface SubmissionFormProps {
  stageId: string;
  challenge?: string;
  /** Raw JSON from the API: optional per-language starter overrides. */
  starterCode: unknown;
  /** Raw JSON from the API; validated here before anything runs. */
  challengeTests: unknown;
  /** Called after a submission is saved, with the progress it earned. */
  onSubmitted?: (progress: SubmissionProgress) => void;
}

export function progressMessage(progress: SubmissionProgress): string | null {
  if (!progress.stageCompleted) return null;
  if (!progress.next) return "You finished the story! Every stage is open for practice.";
  return progress.levelCompleted
    ? `Level complete — Level ${progress.next.levelOrder} is unlocked.`
    : `Stage complete — Stage ${progress.next.stageOrder} is unlocked.`;
}

export function SubmissionForm({ stageId, challenge, starterCode, challengeTests, onSubmitted }: SubmissionFormProps) {
  const { language } = useLanguage();

  // null = no tests; "invalid" = the stored tests are malformed.
  const tests = useMemo<ChallengeTestsInput | "invalid" | null>(() => {
    if (challengeTests == null) return null;
    const parsed = ChallengeTests.safeParse(challengeTests);
    return parsed.success ? parsed.data : "invalid";
  }, [challengeTests]);
  const runnable = tests !== null && tests !== "invalid" ? tests : null;
  const overrides = useMemo(() => {
    const parsed = StarterCode.safeParse(starterCode ?? null);
    return parsed.success ? parsed.data : null;
  }, [starterCode]);

  const starterFor = (lang: Language) =>
    runnable ? starterCodeFor(lang, runnable.functionName, runnable.signature, overrides) : (overrides?.[lang] ?? "");

  // One draft per language, so switching back loses nothing.
  const [drafts, setDrafts] = useState<Partial<Record<Language, string>>>({});
  const codeSubmitted = drafts[language] ?? starterFor(language);

  const [status, setStatus] = useState<FormStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [phase, setPhase] = useState<RunPhase | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [assistStatus, setAssistStatus] = useState<AssistStatus>("idle");
  const [assistAnswer, setAssistAnswer] = useState<string | null>(null);
  const [assistError, setAssistError] = useState<string | null>(null);
  const [useLightweightModel, setUseLightweightModel] = useState(false);

  useEffect(() => {
    try {
      setUseLightweightModel(window.localStorage.getItem("storycode.classroom.usePhi4Mini") === "true");
    } catch {
      // Storage is optional; the in-memory preference still works.
    }
  }, []);

  // Switching language clears the last run without announcing anything.
  useEffect(() => {
    setResult(null);
    setSavedMessage(null);
    setAssistAnswer(null);
    setAssistError(null);
    if (language === "python") preloadPython();
  }, [language]);

  const isEmpty = codeSubmitted.trim() === "";
  const isTooLong = codeSubmitted.length > MAX_CODE_LENGTH;
  const isBusy = status === "running" || status === "submitting";
  const labelId = `code-label-${stageId}`;
  const hintId = `code-hint-${stageId}`;
  const languageLabel = LANGUAGE_LABELS[language];
  const displayName = runnable ? functionNameFor(language, runnable.functionName) : "";

  function handleChange(next: string) {
    setDrafts((d) => ({ ...d, [language]: next }));
    setResult(null);
    setSavedMessage(null);
    setAssistAnswer(null);
    setAssistError(null);
    if (status === "error") setStatus("idle");
  }

  async function run(tests: ChallengeTestsInput): Promise<RunResult> {
    const outcome = await runTests(language, codeSubmitted, tests, setPhase);
    setPhase(null);
    return outcome;
  }

  async function handleRun() {
    if (!runnable || isEmpty || isBusy) return;
    setStatus("running");
    setSavedMessage(null);
    const outcome = await run(runnable);
    setResult(outcome);
    if (outcome.passed) playSuccessChime();
    setStatus("idle");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Busy uses aria-disabled (not `disabled`) so the button keeps focus;
    // this guard is what actually blocks a second submit.
    if (isEmpty || isTooLong || isBusy) return;

    setStatus("submitting");
    setErrorMessage(null);
    setSavedMessage(null);

    let isPassed = false;
    if (runnable) {
      const outcome = await run(runnable);
      setResult(outcome);
      isPassed = outcome.passed;
    }

    try {
      let res: Response;
      try {
        res = await fetch("/api/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stageId, language, codeSubmitted, isPassed }),
        });
      } catch {
        // fetch rejects only when the network fails; its message is browser-specific.
        throw new Error("Network request failed, please check your connection");
      }
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error?.message || "Failed to submit code, please try again");
      }
      setStatus("idle");
      const progress: SubmissionProgress | undefined = data?.progress;
      const base = runnable
        ? isPassed
          ? "Submitted — every test passed!"
          : "Submitted. Some tests are still failing — keep going."
        : "Code submitted successfully!";
      const unlocked = progress ? progressMessage(progress) : null;
      setSavedMessage(unlocked ? `${base} ${unlocked}` : base);
      // One chime per submit, once it's saved (not also after its test run).
      if (isPassed) playSuccessChime();
      if (progress) onSubmitted?.(progress);
    } catch (err) {
      setStatus("error");
      setErrorMessage(
        err instanceof Error && err.message ? err.message : "Network request failed, please check your connection",
      );
    }
  }

  async function handleAssist(mode: "hint" | "explain") {
    if (!result || assistStatus === "loading") return;
    setAssistStatus("loading");
    setAssistAnswer(null);
    setAssistError(null);

    const results = result.cases
      .map((testCase, index) => {
        const outcome = testCase.passed
          ? "passed"
          : testCase.error
            ? `failed with ${testCase.error}`
            : `failed: expected ${testCase.expected}, got ${testCase.actual}`;
        return `Test ${index + 1}: ${outcome}`;
      })
      .join("\n");

    try {
      const response = await fetch("/api/ai/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          language,
          challenge: challenge ?? "Explain this coding challenge.",
          code: codeSubmitted,
          results,
          useLightweightModel,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error?.message ?? "AI help is unavailable right now.");
      setAssistAnswer(data.answer);
      setAssistStatus("idle");
    } catch (err) {
      setAssistStatus("error");
      setAssistError(err instanceof Error ? err.message : "AI help is unavailable right now.");
    }
  }

  const buttonFocus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3 rounded-md border border-neutral-200 bg-neutral-50 p-4">
      <div>
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
          <p id={labelId} className="text-xs font-semibold uppercase text-neutral-500">
            Your solution{" "}
            <span className="ml-1 rounded bg-indigo-100 px-1.5 py-0.5 normal-case text-indigo-800">({languageLabel})</span>
          </p>
          <p id={hintId} className="text-[11px] text-neutral-500">
            Tab indents. Press Esc, then Tab, to leave the editor.
          </p>
        </div>
        <CodeEditor
          value={codeSubmitted}
          onChange={handleChange}
          disabled={isBusy}
          language={language}
          labelledBy={labelId}
          describedBy={hintId}
        />
        {isTooLong && (
          <p className="mt-1 text-xs text-red-700">
            Code length exceeds 10,000 characters limit ({codeSubmitted.length}/{MAX_CODE_LENGTH})
          </p>
        )}
      </div>

      {tests === "invalid" && (
        <p className="text-xs font-medium text-amber-700">
          This stage&apos;s tests couldn&apos;t be loaded, so your code can&apos;t be checked right now.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {runnable && (
          <button
            type="button"
            onClick={handleRun}
            disabled={isEmpty}
            aria-disabled={isBusy || undefined}
            className={`rounded border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100 ${buttonFocus}`}
          >
            Run tests
          </button>
        )}
        <button
          type="submit"
          disabled={isEmpty || isTooLong}
          aria-disabled={isBusy || undefined}
          className={`rounded bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 ${buttonFocus}`}
        >
          Submit Solution
        </button>
      </div>

      {/* Always rendered so submit outcomes are announced (see TestResults). */}
      <p
        role="status"
        className={`min-h-4 text-xs font-medium ${status === "error" ? "text-red-700" : "text-green-700"}`}
      >
        {status === "error" ? errorMessage : savedMessage}
      </p>

      {runnable && (
        <>
          <TestResults
            running={phase !== null}
            loadingPython={phase === "loading"}
            result={result}
            functionName={displayName}
          />
          {result && (
            <section className="border-t border-neutral-200 pt-3" aria-labelledby={`ai-help-${stageId}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 id={`ai-help-${stageId}`} className="text-xs font-semibold text-neutral-700">
                    Optional AI help
                  </h3>
                  <p className="text-[11px] text-neutral-500">Default: Mistral. Phi-4 mini is the lighter option.</p>
                </div>
                <div className="flex gap-2">
                  <label className="inline-flex items-center gap-2 text-xs text-neutral-700">
                    <input
                      type="checkbox"
                      checked={useLightweightModel}
                      onChange={(event) => {
                        const enabled = event.target.checked;
                        setUseLightweightModel(enabled);
                        try {
                          window.localStorage.setItem("storycode.classroom.usePhi4Mini", String(enabled));
                        } catch {
                          // Storage is optional; the in-memory preference still works.
                        }
                      }}
                      className="size-4 accent-indigo-700"
                    />
                    Use Phi-4 mini (lighter)
                  </label>
                  <button
                    type="button"
                    onClick={() => handleAssist(result.passed ? "explain" : "hint")}
                    aria-disabled={assistStatus === "loading" || undefined}
                    className={`rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 ${buttonFocus}`}
                  >
                    {result.passed ? "Explain this" : "Small nudge"}
                  </button>
                </div>
              </div>
              {/* Present before the answer arrives, so the answer is announced. */}
              <p role="status" className="mt-2 whitespace-pre-wrap text-sm leading-6 text-neutral-700">
                {assistStatus === "loading" ? "Thinking…" : (assistAnswer ?? assistError)}
              </p>
            </section>
          )}
        </>
      )}
    </form>
  );
}

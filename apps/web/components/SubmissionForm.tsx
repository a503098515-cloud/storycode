"use client";

// Code editor + submit for one level. Passing all challenge tests saves the
// completion immediately; submit also saves attempts that do not pass.
// Behavior: docs/specs/levels/coding-challenge.md
import { useEffect, useMemo, useState } from "react";
import {
  ChallengeLanguageSchema,
  ChallengeTests,
  type ChallengeLanguage,
  type ChallengeTestsInput,
  type RunResult,
} from "@project/domain/challenge";
import { CodeEditor } from "@/components/CodeEditor";
import { TestResults } from "@/components/TestResults";
import { playSuccessChime, prepareSuccessChime } from "@/lib/chime";
import { runInWorker } from "@/lib/run-in-worker";

type FormStatus = "idle" | "running" | "submitting" | "error";
type AssistStatus = "idle" | "loading" | "error";

const MAX_CODE_LENGTH = 10000;

interface SubmissionFormProps {
  levelId: string;
  challenge?: string;
  starterCode: string | null;
  onSubmissionSaved?: (passed: boolean) => void;
  /** Raw JSON from the API; validated here before anything runs. */
  challengeTests: unknown;
}

export function SubmissionForm({
  levelId,
  challenge,
  starterCode,
  onSubmissionSaved,
  challengeTests,
}: SubmissionFormProps) {
  const [javascriptCode, setJavascriptCode] = useState(starterCode ?? "");
  const [language, setLanguage] = useState<ChallengeLanguage>("javascript");
  const [pythonCode, setPythonCode] = useState(() =>
    createPythonStarterCode(starterCode, challengeTests),
  );
  const [status, setStatus] = useState<FormStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [testsRunning, setTestsRunning] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [savedPass, setSavedPass] = useState(false);
  const [assistStatus, setAssistStatus] = useState<AssistStatus>("idle");
  const [assistMode, setAssistMode] = useState<"hint" | "explain" | null>(null);
  const [assistAnswer, setAssistAnswer] = useState<string | null>(null);
  const [assistError, setAssistError] = useState<string | null>(null);
  const [useLightweightModel, setUseLightweightModel] = useState(false);

  useEffect(() => {
    try {
      setUseLightweightModel(window.localStorage.getItem("storycode.classroom.usePhi4Mini") === "true");
      const savedLanguage = ChallengeLanguageSchema.safeParse(
        window.localStorage.getItem("storycode.challenge.language"),
      );
      if (savedLanguage.success) setLanguage(savedLanguage.data);
    } catch {
      // Storage is optional; in-memory preferences still work.
    }
  }, []);

  // null = this level has no tests; "invalid" = the stored tests are malformed.
  const tests = useMemo<ChallengeTestsInput | "invalid" | null>(() => {
    if (challengeTests == null) return null;
    const parsed = ChallengeTests.safeParse(challengeTests);
    return parsed.success ? parsed.data : "invalid";
  }, [challengeTests]);
  const runnable = tests !== null && tests !== "invalid" ? tests : null;

  const activeCode = language === "javascript" ? javascriptCode : pythonCode;
  const isEmpty = activeCode.trim() === "";
  const isTooLong = activeCode.length > MAX_CODE_LENGTH;
  const isBusy = status === "running" || status === "submitting";
  // Invalid code uses native `disabled`; busy uses aria-disabled so the
  // pressed button keeps focus (a disabled button drops it to <body>).
  const isSubmitDisabled = isEmpty || isTooLong || isBusy;
  const labelId = `code-label-${levelId}`;

  function handleChange(next: string) {
    if (language === "javascript") {
      setJavascriptCode(next);
    } else {
      setPythonCode(next);
    }
    setResult(null);
    setSavedMessage(null);
    setSavedPass(false);
    setAssistAnswer(null);
    setAssistError(null);
    if (status === "error") setStatus("idle");
  }

  function handleLanguageChange(value: string) {
    const parsed = ChallengeLanguageSchema.safeParse(value);
    if (!parsed.success) {
      setStatus("error");
      setErrorMessage("Please select a supported programming language.");
      return;
    }

    setLanguage(parsed.data);
    setResult(null);
    setSavedMessage(null);
    setSavedPass(false);
    setAssistAnswer(null);
    setAssistError(null);
    if (status === "error") setStatus("idle");
    try {
      window.localStorage.setItem("storycode.challenge.language", parsed.data);
    } catch {
      // Storage is optional; the in-memory preference still works.
    }
  }

  async function handleAssist(mode: "hint" | "explain") {
    if (!result || assistStatus === "loading") return;
    setAssistStatus("loading");
    setAssistMode(mode);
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
          code: activeCode,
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

  async function handleRun() {
    if (!runnable || isEmpty || isBusy) return;
    prepareSuccessChime();
    setStatus("running");
    setSavedMessage(null);
    setErrorMessage(null);
    setTestsRunning(true);
    const run = await runInWorker(activeCode, runnable, language);
    setResult(run);
    setTestsRunning(false);
    if (run.passed) playSuccessChime();
    if (!run.passed) {
      setStatus("idle");
      return;
    }

    if (savedPass) {
      setSavedMessage("Level completed — your progress is already saved.");
      setStatus("idle");
      return;
    }

    setStatus("submitting");
    try {
      await saveSubmission(activeCode, true);
      setSavedPass(true);
      setSavedMessage("Level completed — your progress is saved.");
      setStatus("idle");
    } catch (error) {
      setStatus("error");
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to save your progress",
      );
    }
  }

  async function saveSubmission(code: string, isPassed: boolean) {
    let response: Response;
    try {
      response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ levelId, codeSubmitted: code, isPassed }),
      });
    } catch {
      throw new Error("Network request failed, please check your connection");
    }

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(data?.error?.message || "Failed to save your progress");
    }
    onSubmissionSaved?.(isPassed);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitDisabled) return;

    prepareSuccessChime();
    setStatus("submitting");
    setErrorMessage(null);
    setSavedMessage(null);

    let isPassed = false;
    if (runnable) {
      setTestsRunning(true);
      const run = await runInWorker(activeCode, runnable, language);
      setResult(run);
      setTestsRunning(false);
      isPassed = run.passed;
      if (isPassed) playSuccessChime();
    }

    if (isPassed && savedPass) {
      setStatus("idle");
      setSavedMessage("Level completed — your progress is already saved.");
      return;
    }

    try {
      await saveSubmission(activeCode, isPassed);
      if (isPassed) setSavedPass(true);
      setStatus("idle");
      setSavedMessage(
        runnable
          ? isPassed
            ? "Submitted — every test passed!"
            : "Submitted. Some tests are still failing — keep going."
          : "Code submitted successfully!",
      );
    } catch (err) {
      setStatus("error");
      setErrorMessage(
        err instanceof Error && err.message ? err.message : "Network request failed, please check your connection",
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3 rounded-md border border-neutral-200 bg-neutral-50 p-4">
      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <label htmlFor={`language-${levelId}`} className="text-xs font-semibold uppercase text-neutral-500">
            Language
          </label>
          <select
            id={`language-${levelId}`}
            value={language}
            onChange={(event) => handleLanguageChange(event.currentTarget.value)}
            disabled={isBusy}
            className="rounded border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-800"
          >
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
          </select>
        </div>
        <p id={labelId} className="mb-1 block text-xs font-semibold uppercase text-neutral-500">
          Your Solution
        </p>
        <CodeEditor
          value={activeCode}
          onChange={handleChange}
          language={language}
          disabled={isBusy}
          labelledBy={labelId}
        />
        {isTooLong && (
          <p className="mt-1 text-xs text-red-700">
            Code length exceeds 10,000 characters limit ({activeCode.length}/{MAX_CODE_LENGTH})
          </p>
        )}
      </div>

      {tests === "invalid" && (
        <p className="text-xs font-medium text-amber-700">
          This level&apos;s tests couldn&apos;t be loaded, so your code can&apos;t be checked right now.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {runnable && (
          <button
            type="button"
            onClick={handleRun}
            disabled={isEmpty}
            aria-disabled={isBusy || undefined}
            className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
          >
            Run tests
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitDisabled}
          aria-busy={status === "submitting"}
          className="rounded bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {/* Show a spinner while the submission is being sent. */}
          {status === "submitting" ? (
            <span className="inline-flex items-center gap-2">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4 animate-spin"
                fill="none"
              >
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
                <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              Submitting…
            </span>
          ) : (
            "Submit Solution"
          )}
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
          <TestResults running={testsRunning} result={result} functionName={runnable.functionName} />
          {result && (
            <section className="border-t border-neutral-200 pt-3" aria-labelledby={`ai-help-${levelId}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 id={`ai-help-${levelId}`} className="text-xs font-semibold text-neutral-700">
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
                    disabled={assistStatus === "loading"}
                    className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {assistStatus === "loading" ? "Thinking…" : result.passed ? "Explain this" : "Small nudge"}
                  </button>
                </div>
              </div>
              {(assistAnswer || assistError) && (
                <p role="status" className="mt-2 whitespace-pre-wrap text-sm leading-[var(--app-line-height)] text-neutral-700">
                  {assistAnswer ?? assistError}
                </p>
              )}
            </section>
          )}
        </>
      )}
    </form>
  );
}

function createPythonStarterCode(
  starterCode: string | null,
  challengeTests: unknown,
): string {
  const parsed = ChallengeTests.safeParse(challengeTests);
  if (!parsed.success) return "";

  const signature = starterCode?.match(
    /^function\s+[A-Za-z_$][\w$]*\s*\(([^)]*)\)/m,
  );
  const parameters = signature?.[1]?.trim() || "*args";
  return `def ${parsed.data.functionName}(${parameters}):\n    # your code here\n    pass\n`;
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SubmissionForm } from "@/components/SubmissionForm";

type LevelStatus = "completed" | "current" | "locked";
type Difficulty = "easy" | "medium" | "hard";

const DIFFICULTY_GROUPS: { difficulty: Difficulty; label: string; range: string }[] = [
  { difficulty: "easy", label: "Easy", range: "1–2" },
  { difficulty: "medium", label: "Medium", range: "3–4" },
  { difficulty: "hard", label: "Hard", range: "5–6" },
];

type Level = {
  id: string;
  difficulty: Difficulty;
  order: number;
} & (
  | {
      status: "completed" | "current";
      title: string;
      storyText: string;
      codingChallenge: string;
      starterCode: string | null;
      challengeTests: unknown; // validated by SubmissionForm
    }
  | {
      status: "locked";
    }
);

type Status = "loading" | "ready" | "signedOut" | "error";

export function LevelList({ levelId }: { levelId?: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("loading");
  const [levels, setLevels] = useState<Level[]>([]);
  const [selectedLevelId, setSelectedLevelId] = useState<string | null>(null);
  const [activeDifficulty, setActiveDifficulty] = useState<Difficulty>("easy");
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0); // bump to refetch
  const [selectingId, setSelectingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false; // ignore a late response if the component unmounted

    async function load() {
      try {
        const res = await fetch("/api/levels");
        if (res.status === 401) {
          if (!cancelled) setStatus("signedOut");
          return;
        }
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setMessage(data?.error?.message ?? "Something went wrong");
          setStatus("error");
          return;
        }
        const nextLevels = data.levels as Level[];
        setLevels(nextLevels);
        const selectedLevel =
          nextLevels.find((item) => item.id === levelId) ??
          nextLevels.find((item) => item.id === data.currentLevelId) ??
          nextLevels.find((item) => item.status === "current") ??
          nextLevels[0];
        setSelectedLevelId(selectedLevel?.id ?? null);
        setActiveDifficulty(selectedLevel?.difficulty ?? "easy");
        setStatus("ready");
      } catch {
        if (cancelled) return;
        setMessage("Couldn't reach the server. Check your connection and try again.");
        setStatus("error");
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [attempt, levelId]);

  function reload() {
    setStatus("loading");
    setAttempt((a) => a + 1);
  }

  async function selectLevel(id: string) {
    if (selectingId) return;
    setSelectingId(id);
    setMessage("");
    try {
      const response = await fetch("/api/progress", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentLevelId: id }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error?.message ?? "Unable to save your level");
      }
      setSelectedLevelId(id);
      const selectedLevel = levels.find((item) => item.id === id);
      if (selectedLevel) setActiveDifficulty(selectedLevel.difficulty);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save your level");
    } finally {
      setSelectingId(null);
    }
  }

  async function refreshLevelStatuses() {
    try {
      const response = await fetch("/api/levels");
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error?.message ?? "Unable to refresh your levels");
      }
      const nextLevels = data.levels as Level[];
      setLevels(nextLevels);
      if (!levelId && data.currentLevelId) {
        setSelectedLevelId(data.currentLevelId);
        const currentLevel = nextLevels.find((item) => item.id === data.currentLevelId);
        if (currentLevel) setActiveDifficulty(currentLevel.difficulty);
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? `Your solution was saved, but level status could not be refreshed: ${error.message}`
          : "Your solution was saved, but level status could not be refreshed.",
      );
    }
  }

  if (status === "loading") {
    return (
      <section aria-labelledby="levels-heading" aria-busy="true" className="space-y-4">
        <div>
          <h2 id="levels-heading" className="text-lg font-semibold text-neutral-900">Your challenges</h2>
          <p className="mt-1 text-sm text-neutral-500">Loading your learning path…</p>
        </div>
        <ul className="space-y-3">
          {[0, 1].map((i) => (
            <li key={i} className="animate-pulse rounded-xl border border-neutral-200 bg-white p-5">
              <div className="h-3 w-16 rounded bg-neutral-200" />
              <div className="mt-3 h-5 w-48 rounded bg-neutral-200" />
              <div className="mt-4 h-3 w-full rounded bg-neutral-100" />
              <div className="mt-2 h-3 w-3/4 rounded bg-neutral-100" />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  if (status === "signedOut") {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-6 text-center">
        <p className="text-neutral-600">Your session ended.</p>
        <a href="/login" className="mt-3 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          Sign in again
        </a>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="font-medium text-red-800">We couldn’t load your challenges</p>
        <p className="mt-1 text-sm text-red-700">{message}</p>
        <button onClick={reload} className="mt-4 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-800 hover:bg-red-100">
          Retry
        </button>
      </div>
    );
  }

  // status === "ready". "Empty" is computed, not stored.
  if (levels.length === 0) {
    return (
      <section aria-labelledby="levels-heading" className="space-y-4">
        <div>
          <h2 id="levels-heading" className="text-lg font-semibold text-neutral-900">Your challenges</h2>
          <p className="mt-1 text-sm text-neutral-500">Pick a challenge to continue your learning path.</p>
        </div>
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center">
          <p className="font-medium text-neutral-700">No levels are available yet.</p>
          <p className="mt-1 text-sm text-neutral-500">Check back later or reload the list.</p>
          <button onClick={reload} className="mt-4 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50">
          Reload
          </button>
        </div>
      </section>
    );
  }

  const selectedId = selectedLevelId ?? levelId;
  const selectedIndex = selectedId
    ? levels.findIndex((level) => level.id === selectedId)
    : 0;
  const level = levels[selectedIndex];
  if (!level) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="font-medium text-red-800">This level isn’t available.</p>
        <Link href="/" className="mt-3 inline-block text-sm font-semibold text-indigo-700 hover:underline">
          Return to the first level
        </Link>
      </div>
    );
  }

  if (level.status === "locked") {
    return (
      <div role="alert" className="rounded-xl border border-neutral-200 bg-neutral-50 p-6 text-center">
        <p className="font-medium text-neutral-700">This level is locked.</p>
        <Link href="/" className="mt-3 inline-block text-sm font-semibold text-indigo-700 hover:underline">
          Return to your level progress
        </Link>
      </div>
    );
  }

  const previousLevel = selectedIndex > 0 ? levels[selectedIndex - 1] : null;
  const nextLevel = levels[selectedIndex + 1];
  const completedCount = levels.filter((item) => item.status === "completed").length;

  return (
    <section aria-labelledby="levels-heading" className="space-y-4">
      <nav aria-label="Course progress" className="rounded-xl border border-neutral-200 bg-white p-4">
        <div className="flex items-center justify-between text-sm">
          <h2 className="font-semibold text-neutral-900">Course progress</h2>
          <span className="text-neutral-500">{completedCount} of {levels.length} completed</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-100">
          <div
            role="progressbar"
            aria-label="Levels completed"
            aria-valuemin={0}
            aria-valuemax={levels.length}
            aria-valuenow={completedCount}
            className="h-full rounded-full bg-indigo-600 transition-[width]"
            style={{ width: `${(completedCount / levels.length) * 100}%` }}
          />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {DIFFICULTY_GROUPS.map((group) => (
            <button
              key={group.difficulty}
              type="button"
              aria-pressed={activeDifficulty === group.difficulty}
              onClick={() => setActiveDifficulty(group.difficulty)}
              className={`rounded-lg border px-2 py-2 text-xs font-semibold sm:text-sm ${
                activeDifficulty === group.difficulty
                  ? "border-indigo-300 bg-indigo-50 text-indigo-900"
                  : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
              }`}
            >
              {group.label}
              <span className="block text-[10px] font-normal sm:text-xs">
                Levels {group.range}
              </span>
            </button>
          ))}
        </div>
        <div className="mt-3 overflow-x-auto">
          {DIFFICULTY_GROUPS.filter(
            (group) => group.difficulty === activeDifficulty,
          ).map((group) => {
            const groupLevels = levels.filter(
              (item) => item.difficulty === group.difficulty,
            );
            return (
              <ol
                key={group.difficulty}
                aria-label={`${group.label} level status`}
                className="flex min-w-[320px] items-center"
              >
                {groupLevels.map((item, index) => (
                  <li key={item.id} className="flex min-w-0 flex-1 items-center">
                    {item.status === "locked" ? (
                      <span
                        role="img"
                        aria-label={`Level ${item.order} locked`}
                        className="flex size-8 shrink-0 cursor-not-allowed items-center justify-center rounded-full border border-neutral-200 bg-neutral-100 text-neutral-400"
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-4">
                          <rect x="5" y="10" width="14" height="11" rx="2" stroke="currentColor" strokeWidth="2" />
                          <path d="M8 10V7a4 4 0 1 1 8 0v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </span>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Level ${item.order}: ${item.title}, ${item.status}`}
                        aria-current={item.id === selectedId ? "page" : undefined}
                        disabled={selectingId !== null}
                        onClick={() => void selectLevel(item.id)}
                        className={`flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold disabled:opacity-60 ${
                          item.id === selectedId
                            ? "border-indigo-500 bg-indigo-50 text-indigo-900"
                            : item.status === "completed"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                              : "border-indigo-300 bg-white text-indigo-700 hover:bg-indigo-50"
                        }`}
                      >
                        {selectingId === item.id ? "…" : item.status === "completed" ? "✓" : item.order}
                      </button>
                    )}
                    {index < groupLevels.length - 1 && (
                      <span
                        aria-hidden="true"
                        className={`mx-0.5 h-0.5 min-w-1 flex-1 ${
                          item.status === "completed" ? "bg-emerald-300" : "bg-neutral-200"
                        }`}
                      />
                    )}
                  </li>
                ))}
              </ol>
            );
          })}
        </div>
        {message && <p role="alert" className="mt-2 text-sm text-red-700">{message}</p>}
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <span className="capitalize">{level.difficulty}</span> · Level {level.order} of {levels.length}
          </p>
          <h2 id="levels-heading" className="mt-1 text-lg font-semibold text-neutral-900">
            {level.title}
          </h2>
        </div>
      </div>
      <article aria-labelledby={`level-title-${level.id}`} className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
        <p id={`level-title-${level.id}`} className="leading-[var(--app-line-height)] text-neutral-600">{level.storyText}</p>
        <div className="rounded-lg bg-neutral-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Your challenge</p>
          <p className="mt-1 text-sm leading-[var(--app-line-height)] text-neutral-700">{level.codingChallenge}</p>
        </div>
        <SubmissionForm
          key={level.id}
          levelId={level.id}
          challenge={level.codingChallenge}
          starterCode={level.starterCode}
          challengeTests={level.challengeTests}
          onSubmissionSaved={(passed) => {
            if (passed) void refreshLevelStatuses();
            router.refresh();
          }}
        />
      </article>
      <LevelNavigation
        onPrevious={
          previousLevel && previousLevel.status !== "locked"
            ? () => void selectLevel(previousLevel.id)
            : null
        }
        onNext={
          nextLevel && nextLevel.status !== "locked"
            ? () => void selectLevel(nextLevel.id)
            : null
        }
        currentOrder={level.order}
        total={levels.length}
      />
    </section>
  );
}

function LevelNavigation({
  onPrevious,
  onNext,
  currentOrder,
  total,
}: {
  onPrevious: (() => void) | null;
  onNext: (() => void) | null;
  currentOrder: number;
  total: number;
}) {
  return (
    <nav aria-label="Level navigation" className="flex items-center justify-between">
      {onPrevious ? (
        <button type="button" onClick={onPrevious} aria-label="Previous level" title="Previous level" className="flex size-10 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
            <path d="m14.5 5-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      ) : <span />}
      <span className="text-sm text-neutral-500">{currentOrder} / {total}</span>
      {onNext ? (
        <button type="button" onClick={onNext} aria-label="Next level" title="Next level" className="flex size-10 items-center justify-center rounded-full bg-indigo-600 text-white hover:bg-indigo-700">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
            <path d="m9.5 5 7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      ) : <span />}
    </nav>
  );
}
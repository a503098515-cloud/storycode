"use client";

// The story: each level is a chapter of three stages, shown one level per
// page. Shows where the player is ("Continue: Level 2, Stage 1"), the level's
// stage stepper, the selected stage's story and editor, and arrows to the
// previous and next level. Progress comes from GET /api/levels and is
// refreshed after every saved submission.
// Behavior: docs/specs/levels/levels.md, docs/specs/levels/stages.md
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { StageStatus } from "@project/domain";
import { SubmissionForm } from "@/components/SubmissionForm";

type Stage = {
  id: string;
  order: number;
  title: string;
  storyText: string;
  outroText: string;
  codingChallenge: string;
  starterCode: unknown;
  challengeTests: unknown; // validated by SubmissionForm
  status: StageStatus;
};

type Level = {
  id: string;
  title: string;
  storyText: string;
  concept: string;
  order: number;
  stages: Stage[];
};

type Status = "loading" | "ready" | "signedOut" | "error";

const STATUS_LABEL: Record<StageStatus, string> = {
  completed: "Completed",
  current: "Current",
  locked: "Locked",
};

/** The stage a level opens on: its current stage, else its last completed one. */
function defaultStage(level: Level): Stage | null {
  return (
    level.stages.find((s) => s.status === "current") ??
    [...level.stages].reverse().find((s) => s.status === "completed") ??
    null
  );
}

/** Shows `levelId`, or on the home page the level the player is up to. */
export function LevelList({ levelId }: { levelId?: string }) {
  const [status, setStatus] = useState<Status>("loading");
  const [levels, setLevels] = useState<Level[]>([]);
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0); // bump to refetch with the skeleton
  const [selected, setSelected] = useState<Record<string, string>>({});
  // On the home page, the level stays put after a submission, so passing a
  // level's last stage shows its ending instead of jumping to the next level.
  const [pinnedLevelId, setPinnedLevelId] = useState<string | null>(null);
  const focusTarget = useRef<string | null>(null);

  const load = useCallback(async (signal?: { cancelled: boolean }) => {
    try {
      const res = await fetch("/api/levels");
      if (res.status === 401) {
        if (!signal?.cancelled) setStatus("signedOut");
        return;
      }
      const data = await res.json();
      if (signal?.cancelled) return;
      if (!res.ok) {
        setMessage(data?.error?.message ?? "Something went wrong");
        setStatus("error");
        return;
      }
      setLevels(data.levels);
      setStatus("ready");
    } catch {
      if (signal?.cancelled) return;
      setMessage("Couldn't reach the server. Check your connection and try again.");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    const signal = { cancelled: false }; // ignore a late response after unmount
    load(signal);
    return () => {
      signal.cancelled = true;
    };
  }, [attempt, load]);

  // Move focus to a stage heading after "Go to stage" re-renders the list.
  useEffect(() => {
    if (!focusTarget.current) return;
    const heading = document.getElementById(`stage-heading-${focusTarget.current}`);
    if (heading) {
      heading.focus();
      heading.scrollIntoView?.({ block: "start", behavior: "smooth" });
      focusTarget.current = null;
    }
  });

  function reload() {
    setStatus("loading");
    setAttempt((a) => a + 1);
  }

  function selectedStage(level: Level): Stage | null {
    const chosen = level.stages.find((s) => s.id === selected[level.id] && s.status !== "locked");
    return chosen ?? defaultStage(level);
  }

  function goToStage(stageId: string, focus: boolean) {
    const level = levels.find((l) => l.stages.some((s) => s.id === stageId));
    if (!level) return;
    setSelected((current) => ({ ...current, [level.id]: stageId }));
    if (focus) focusTarget.current = stageId;
  }

  if (status === "loading") {
    return (
      <section aria-labelledby="levels-heading" aria-busy="true" className="space-y-4">
        <div>
          <h2 id="levels-heading" className="text-lg font-semibold text-neutral-900">Your story</h2>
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
        <p className="font-medium text-red-800">We couldn’t load your story</p>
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
          <h2 id="levels-heading" className="text-lg font-semibold text-neutral-900">Your story</h2>
          <p className="mt-1 text-sm text-neutral-500">Pick up where you left off.</p>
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

  const allStages = levels.flatMap((level) => level.stages.map((stage) => ({ level, stage })));
  const current = allStages.find(({ stage }) => stage.status === "current") ?? null;
  const completedCount = allStages.filter(({ stage }) => stage.status === "completed").length;
  const isOpen = (level: Level) => level.stages.some((s) => s.status !== "locked");

  const homeLevel = levels.find((l) => l.id === pinnedLevelId) ?? current?.level ?? levels[levels.length - 1];
  const level = levelId ? levels.find((l) => l.id === levelId) : homeLevel;
  if (!level) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="font-medium text-red-800">This level isn’t available.</p>
        <Link href="/" className="mt-3 inline-block text-sm font-semibold text-indigo-700 hover:underline">
          Go to your current stage
        </Link>
      </div>
    );
  }

  const index = levels.indexOf(level);
  const previousLevel = index > 0 ? levels[index - 1] : null;
  const nextLevel = levels[index + 1] ?? null;
  const shown = selectedStage(level);
  const levelLocked = !isOpen(level);
  const nextHere = current && current.level.id === level.id ? current : null;

  return (
    <section aria-labelledby="levels-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Level {level.order} of {levels.length} · {level.concept}
          </p>
          <h2 id="levels-heading" className="mt-1 text-lg font-semibold text-neutral-900">
            {level.title}
          </h2>
        </div>
        <span className="text-sm text-neutral-500">
          {completedCount} of {allStages.length} stages complete
        </span>
      </div>

      <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
        {current ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-indigo-900">
              <span className="font-semibold">Continue:</span> Level {current.level.order}, Stage {current.stage.order} —{" "}
              {current.stage.title}
            </p>
            <GoTo
              target={current}
              here={current.level.id === level.id}
              onGoTo={(id) => goToStage(id, true)}
              className="bg-indigo-600 hover:bg-indigo-700 focus-visible:outline-indigo-600"
              withTitle={false}
            />
          </div>
        ) : (
          <p className="text-sm text-indigo-900">
            <span className="font-semibold">Story complete.</span> Lumen is lit again. Every stage is open for practice.
          </p>
        )}
      </div>

      <article aria-labelledby="levels-heading" className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
        <ol
          aria-label={`Stages in Level ${level.order}`}
          className="relative grid grid-cols-3 gap-2 before:absolute before:left-[16.666%] before:right-[16.666%] before:top-4 before:h-px before:bg-neutral-300"
        >
          {level.stages.map((stage) => (
            <StageStep
              key={stage.id}
              stage={stage}
              selected={shown?.id === stage.id}
              onSelect={() => goToStage(stage.id, false)}
            />
          ))}
        </ol>

        {levelLocked ? (
          <p className="rounded-lg bg-neutral-50 p-4 text-sm text-neutral-600">
            Locked. Finish Level {level.order - 1} to open this chapter.
          </p>
        ) : (
          <>
            <p className="leading-7 text-neutral-600">{level.storyText}</p>
            {shown && (
              <StagePanel
                key={shown.id}
                stage={shown}
                nextStage={current && current.stage.id !== shown.id ? current : null}
                nextIsHere={nextHere !== null}
                onSubmitted={() => {
                  // Keep this stage open (and its form mounted, so focus
                  // stays on Submit) while the progress refreshes.
                  setSelected((selection) => ({ ...selection, [level.id]: shown.id }));
                  setPinnedLevelId(level.id);
                  load();
                }}
                onGoTo={(id) => goToStage(id, true)}
              />
            )}
          </>
        )}
      </article>

      <LevelNavigation
        previous={previousLevel}
        next={nextLevel && isOpen(nextLevel) ? nextLevel : null}
        currentOrder={level.order}
        total={levels.length}
      />
    </section>
  );
}

/** "Go to Level N, Stage M": a button on the same page, a link to another level's page. */
function GoTo({
  target,
  here,
  onGoTo,
  className,
  withTitle = true,
}: {
  target: { level: Level; stage: Stage };
  here: boolean;
  onGoTo: (stageId: string) => void;
  className: string;
  withTitle?: boolean;
}) {
  const where = `Go to Level ${target.level.order}, Stage ${target.stage.order}`;
  const label = withTitle ? `${where}: ${target.stage.title}` : where;
  const style = `inline-block rounded-lg px-3 py-1.5 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`;
  return here ? (
    <button type="button" onClick={() => onGoTo(target.stage.id)} className={style}>
      {label}
    </button>
  ) : (
    <Link href={`/levels/${target.level.id}`} className={style}>
      {label}
    </Link>
  );
}

function LevelNavigation({
  previous,
  next,
  currentOrder,
  total,
}: {
  previous: Level | null;
  next: Level | null;
  currentOrder: number;
  total: number;
}) {
  return (
    <nav aria-label="Level navigation" className="flex items-center justify-between">
      {previous ? (
        <Link
          href={`/levels/${previous.id}`}
          aria-label={`Previous level: ${previous.title}`}
          title={`Previous level: ${previous.title}`}
          className="flex size-10 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
            <path d="m14.5 5-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-neutral-500">
        Level {currentOrder} of {total}
      </span>
      {next ? (
        <Link
          href={`/levels/${next.id}`}
          aria-label={`Next level: ${next.title}`}
          title={`Next level: ${next.title}`}
          className="flex size-10 items-center justify-center rounded-full bg-indigo-600 text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
            <path d="m9.5 5 7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

function StageStep({ stage, selected, onSelect }: { stage: Stage; selected: boolean; onSelect: () => void }) {
  const icon =
    stage.status === "completed" ? (
      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="size-4">
        <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ) : stage.status === "locked" ? (
      <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="size-3.5">
        <rect x="3.25" y="7" width="9.5" height="6.25" rx="1.25" stroke="currentColor" strokeWidth="1.5" />
        <path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ) : (
      <span aria-hidden="true">{stage.order}</span>
    );

  const circle = {
    completed: "bg-green-600 text-white",
    current: "bg-indigo-600 text-white ring-4 ring-indigo-100",
    locked: "border border-neutral-300 bg-white text-neutral-400",
  }[stage.status];

  const body = (
    <>
      <span className={`flex size-8 items-center justify-center rounded-full text-sm font-semibold ${circle}`}>{icon}</span>
      <span className="mt-2 text-xs font-semibold text-neutral-800">Stage {stage.order}</span>
      <span className="mt-0.5 text-[11px] text-neutral-600">{STATUS_LABEL[stage.status]}</span>
    </>
  );

  return (
    <li aria-current={stage.status === "current" ? "step" : undefined} className="z-10 flex flex-col items-center text-center">
      {stage.status === "locked" ? (
        <span className="flex flex-col items-center">{body}</span>
      ) : (
        <button
          type="button"
          onClick={onSelect}
          aria-pressed={selected}
          className={`flex flex-col items-center rounded-lg px-2 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
            selected ? "bg-indigo-50" : "hover:bg-neutral-50"
          }`}
        >
          {body}
        </button>
      )}
    </li>
  );
}

function StagePanel({
  stage,
  nextStage,
  nextIsHere,
  onSubmitted,
  onGoTo,
}: {
  stage: Stage;
  nextStage: { level: Level; stage: Stage } | null;
  nextIsHere: boolean;
  onSubmitted: () => void;
  onGoTo: (stageId: string) => void;
}) {
  return (
    <section aria-labelledby={`stage-heading-${stage.id}`} className="space-y-3 border-t border-neutral-100 pt-4">
      <h3 id={`stage-heading-${stage.id}`} tabIndex={-1} className="text-base font-semibold text-neutral-900 focus:outline-none">
        Stage {stage.order}: {stage.title}
      </h3>
      <p className="leading-7 text-neutral-700">{stage.storyText}</p>
      <div className="rounded-lg bg-neutral-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Your challenge</p>
        <p className="mt-1 whitespace-pre-line text-sm leading-6 text-neutral-700">{stage.codingChallenge}</p>
      </div>
      <SubmissionForm
        stageId={stage.id}
        challenge={stage.codingChallenge}
        starterCode={stage.starterCode}
        challengeTests={stage.challengeTests}
        onSubmitted={onSubmitted}
      />
      {stage.status === "completed" && (
        <div className="space-y-3 rounded-lg border border-green-200 bg-green-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-green-800">The story continues</p>
          <p className="leading-7 text-neutral-800">{stage.outroText}</p>
          {nextStage && (
            <GoTo
              target={nextStage}
              here={nextIsHere}
              onGoTo={onGoTo}
              className="bg-green-700 hover:bg-green-800 focus-visible:outline-green-700"
            />
          )}
        </div>
      )}
    </section>
  );
}

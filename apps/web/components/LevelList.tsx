"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SubmissionForm } from "@/components/SubmissionForm";


type Level = {
  id: string;
  title: string;
  storyText: string;
  codingChallenge: string;
  starterCode: string | null;
  challengeTests: unknown; // validated by SubmissionForm
  order: number;
};

type Status = "loading" | "ready" | "signedOut" | "error";

export function LevelList({ levelId }: { levelId?: string }) {
  const [status, setStatus] = useState<Status>("loading");
  const [levels, setLevels] = useState<Level[]>([]);
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0); // bump to refetch
  const [passed, setPassed] = useState(false);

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
        setLevels(data.levels);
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
  }, [attempt]);

  function reload() {
    setStatus("loading");
    setAttempt((a) => a + 1);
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

  const selectedIndex = levelId ? levels.findIndex((level) => level.id === levelId) : 0;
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

  const previousLevel = selectedIndex > 0 ? levels[selectedIndex - 1] : null;
  const nextLevel = levels[selectedIndex + 1];

  return (
    <section aria-labelledby="levels-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Level {level.order} of {levels.length}
          </p>
          <h2 id="levels-heading" className="mt-1 text-lg font-semibold text-neutral-900">
            {level.title}
          </h2>
        </div>
      </div>
      <article aria-labelledby={`level-title-${level.id}`} className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
        <p id={`level-title-${level.id}`} className="leading-7 text-neutral-600">{level.storyText}</p>
        <div className="rounded-lg bg-neutral-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Your challenge</p>
          <p className="mt-1 text-sm leading-6 text-neutral-700">{level.codingChallenge}</p>
        </div>
        <SubmissionForm
          levelId={level.id}
          challenge={level.codingChallenge}
          starterCode={level.starterCode}
          challengeTests={level.challengeTests}
          onTestsPassedChange={setPassed}
        />
      </article>
      <LevelNavigation
        previousHref={previousLevel ? `/levels/${previousLevel.id}` : null}
        nextHref={nextLevel && passed ? `/levels/${nextLevel.id}` : null}
        nextTitle={nextLevel?.title}
        currentOrder={level.order}
        total={levels.length}
      />
    </section>
  );
}

function LevelNavigation({
  previousHref,
  nextHref,
  nextTitle,
  currentOrder,
  total,
}: {
  previousHref: string | null;
  nextHref: string | null;
  nextTitle?: string;
  currentOrder: number;
  total: number;
}) {
  return (
    <nav aria-label="Level navigation" className="flex items-center justify-between">
      {previousHref ? (
        <Link href={previousHref} aria-label="Previous level" title="Previous level" className="flex size-10 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
            <path d="m14.5 5-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      ) : <span />}
      <span className="text-sm text-neutral-500">{currentOrder} / {total}</span>
      {nextHref ? (
        <Link href={nextHref} aria-label={`Next level: ${nextTitle}`} title={`Next level: ${nextTitle}`} className="flex size-10 items-center justify-center rounded-full bg-indigo-600 text-white hover:bg-indigo-700">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
            <path d="m9.5 5 7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      ) : <span />}
    </nav>
  );
}
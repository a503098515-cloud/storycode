import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RunResult } from "@project/domain/challenge";

vi.mock("@/components/CodeEditor", () => ({
  CodeEditor: ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
    <textarea aria-label="Your Solution" value={value} onChange={(event) => onChange(event.target.value)} />
  ),
}));
vi.mock("@/lib/run-in-worker", () => ({ runInWorker: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const { LevelList } = await import("@/components/LevelList");
const { runInWorker } = await import("@/lib/run-in-worker");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const firstLevel = {
  id: "level-one",
  title: "First level",
  storyText: "The story begins.",
  codingChallenge: "Return hello.",
  starterCode: "function greet() {}",
  challengeTests: { functionName: "greet", cases: [{ args: [], expected: "hello" }] },
};
const secondLevel = {
  id: "level-two",
  title: "Second level",
  storyText: "The story continues.",
  codingChallenge: "Count the coins.",
  starterCode: "function add(a, b) {}",
  challengeTests: { functionName: "add", cases: [{ args: [1, 2], expected: 3 }] },
};

const levels = [
  {
    ...firstLevel,
    difficulty: "easy",
    order: 1,
    status: "current",
  },
  {
    id: "level-two",
    difficulty: "easy",
    order: 2,
    status: "locked",
  },
];

const unlockedLevels = [
  { ...firstLevel, difficulty: "easy", order: 1, status: "completed" },
  { ...secondLevel, difficulty: "easy", order: 2, status: "current" },
];

describe("level navigation", () => {
  it("advances to the next unlocked level after all challenge tests pass", async () => {
    const failed: RunResult = {
      passed: false,
      cases: [{ passed: false, args: "[]", expected: '"hello"', actual: "undefined" }],
    };
    const passed: RunResult = {
      passed: true,
      cases: [{ passed: true, args: "[]", expected: '"hello"', actual: '"hello"' }],
    };
    vi.mocked(runInWorker).mockResolvedValueOnce(failed).mockResolvedValueOnce(passed);
    let levelFetchCount = 0;
    vi.stubGlobal("fetch", vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === "POST") return new Response("{}");
      const currentLevels = levelFetchCount++ === 0 ? levels : unlockedLevels;
      const currentLevelId = currentLevels === levels ? "level-one" : "level-two";
      return new Response(JSON.stringify({ levels: currentLevels, currentLevelId }));
    }));

    render(<LevelList />);
    await screen.findByText("The story begins.");
    expect(screen.queryByRole("button", { name: "Next level" })).toBeNull();

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Run tests" })));
    expect(screen.queryByRole("button", { name: "Next level" })).toBeNull();

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Run tests" })));
    expect(await screen.findByText("The story continues.")).toBeTruthy();
  });
});
// One level per page: the previous/next arrows follow saved progress, so the
// next arrow is there after a reload once the next level is open.
// Behavior: docs/specs/levels/levels.md, docs/specs/levels/stages.md
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/CodeEditor", () => ({
  CodeEditor: ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
    <textarea aria-label="Your solution" value={value} onChange={(event) => onChange(event.target.value)} />
  ),
}));
vi.mock("@/lib/run-in-worker", () => ({ runTests: vi.fn(), preloadPython: vi.fn() }));

const { LevelList } = await import("@/components/LevelList");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

type Status = "completed" | "current" | "locked";
const tests = {
  functionName: "greet",
  signature: { params: [{ name: "name", type: "string" }], returns: "string" },
  cases: [{ args: ["Ada"], expected: "Hello, Ada!" }],
};
const stage = (id: string, order: number, status: Status) => ({
  id,
  order,
  title: `Title ${id}`,
  storyText: `Intro ${id}`,
  outroText: `Ending ${id}`,
  codingChallenge: "Write greet(name).",
  starterCode: null,
  challengeTests: tests,
  status,
});
const levels = (l1: Status[], l2: Status[]) => [
  { id: "level-one", order: 1, title: "First level", concept: "Functions", storyText: "The story begins.", stages: l1.map((s, i) => stage(`a${i}`, i + 1, s)) },
  { id: "level-two", order: 2, title: "Second level", concept: "Numbers", storyText: "The story continues.", stages: l2.map((s, i) => stage(`b${i}`, i + 1, s)) },
];

function stub(data: unknown) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ levels: data, language: "python" }) }));
}

describe("level navigation", () => {
  it("hides the next arrow while the next level is locked", async () => {
    stub(levels(["completed", "current", "locked"], ["locked", "locked", "locked"]));
    await act(async () => render(<LevelList />));
    expect(screen.getByText("The story begins.")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Next level: Second level" })).toBeNull();
  });

  it("shows the next arrow once saved progress opens the next level", async () => {
    stub(levels(["completed", "completed", "completed"], ["current", "locked", "locked"]));
    await act(async () => render(<LevelList levelId="level-one" />));
    expect(screen.getByRole("link", { name: "Next level: Second level" }).getAttribute("href")).toBe("/levels/level-two");
  });

  it("links back to the previous level, and the home page opens on the current level", async () => {
    stub(levels(["completed", "completed", "completed"], ["current", "locked", "locked"]));
    await act(async () => render(<LevelList />));
    expect(screen.getByRole("heading", { level: 2, name: "Second level" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Previous level: First level" }).getAttribute("href")).toBe("/levels/level-one");
  });

  it("says when a level id doesn't exist", async () => {
    stub(levels(["current", "locked", "locked"], ["locked", "locked", "locked"]));
    await act(async () => render(<LevelList levelId="nope" />));
    expect(screen.getByRole("alert").textContent).toContain("This level isn’t available.");
  });
});

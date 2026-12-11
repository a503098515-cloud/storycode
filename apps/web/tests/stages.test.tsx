// The stage stepper, "Continue" summary and the story ending, found by role
// and name. Behavior: docs/specs/levels/stages.md
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/CodeEditor", () => ({
  CodeEditor: ({ value, onChange, labelledBy }: { value: string; onChange: (v: string) => void; labelledBy: string }) => (
    <textarea aria-labelledby={labelledBy} value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));
vi.mock("@/lib/run-in-worker", () => ({
  runTests: vi.fn().mockResolvedValue({ passed: true, cases: [{ passed: true, args: "1", expected: "2", actual: "2" }] }),
  preloadPython: vi.fn(),
}));

const { LevelList } = await import("@/components/LevelList");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const tests = {
  functionName: "add_one",
  signature: { params: [{ name: "n", type: "int" }], returns: "int" },
  cases: [{ args: [1], expected: 2 }],
};

type Status = "completed" | "current" | "locked";
const stage = (id: string, order: number, status: Status) => ({
  id,
  order,
  title: `Title ${id}`,
  storyText: `Intro ${id}`,
  outroText: `Ending ${id}`,
  codingChallenge: "Write add_one(n).",
  starterCode: null,
  challengeTests: tests,
  status,
});
const levels = (s: [Status, Status, Status, Status, Status, Status]) => [
  { id: "L1", order: 1, title: "The City Gate", concept: "Functions", storyText: "Chapter one.", stages: [stage("a", 1, s[0]), stage("b", 2, s[1]), stage("c", 3, s[2])] },
  { id: "L2", order: 2, title: "Coin Street", concept: "Numbers", storyText: "Chapter two.", stages: [stage("d", 1, s[3]), stage("e", 2, s[4]), stage("f", 3, s[5])] },
];

function stubApi(...responses: unknown[]) {
  const queue = [...responses];
  const fetchMock = vi.fn(async (url: string) => {
    if (url === "/api/levels") return { ok: true, status: 200, json: async () => ({ levels: queue.shift(), language: "python" }) };
    return {
      ok: true,
      status: 201,
      json: async () => ({
        submission: {},
        progress: { stageCompleted: true, levelCompleted: false, next: { id: "b", levelOrder: 1, stageOrder: 2, title: "Title b" } },
      }),
    };
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("LevelList stages", () => {
  it("shows each stage's status in text and marks the current one", async () => {
    stubApi(levels(["completed", "current", "locked", "locked", "locked", "locked"]));
    await act(async () => render(<LevelList />));

    const steps = within(screen.getByRole("list", { name: "Stages in Level 1" })).getAllByRole("listitem");
    // The circle's number/icon is aria-hidden; the text says the status.
    expect(steps.map((li) => li.textContent?.replace(/^\d/, ""))).toEqual(["Stage 1Completed", "Stage 2Current", "Stage 3Locked"]);
    expect(steps.map((li) => li.getAttribute("aria-current"))).toEqual([null, "step", null]);
    // Locked stages can't be opened: they aren't buttons.
    expect(within(steps[2]).queryByRole("button")).toBeNull();
    expect(screen.getByText(/Continue:/).parentElement?.textContent).toBe("Continue: Level 1, Stage 2 — Title b");
  });

  it("opens the current stage, and a locked level's page stays closed", async () => {
    stubApi(levels(["completed", "current", "locked", "locked", "locked", "locked"]));
    await act(async () => render(<LevelList />));
    expect(screen.getByRole("heading", { name: "Stage 2: Title b" })).toBeTruthy();
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    cleanup();

    stubApi(levels(["completed", "current", "locked", "locked", "locked", "locked"]));
    await act(async () => render(<LevelList levelId="L2" />));
    expect(screen.getByText("Locked. Finish Level 1 to open this chapter.")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
    // The way back to the current stage is a link to its level's page.
    expect(screen.getByRole("link", { name: "Go to Level 1, Stage 2" }).getAttribute("href")).toBe("/levels/L1");
  });

  it("after a passing submit, shows the story ending and a way on, with focus still on Submit", async () => {
    stubApi(
      levels(["current", "locked", "locked", "locked", "locked", "locked"]),
      levels(["completed", "current", "locked", "locked", "locked", "locked"]),
    );
    await act(async () => render(<LevelList />));
    const submit = screen.getByRole("button", { name: "Submit Solution" });
    submit.focus();
    await act(async () => fireEvent.click(submit));

    expect(screen.getByRole("heading", { name: "Stage 1: Title a" })).toBeTruthy();
    expect(screen.getByText("Ending a")).toBeTruthy();
    expect(submit).toBe(document.activeElement);

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Go to Level 1, Stage 2: Title b" })));
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Stage 2: Title b" }));
  });

  it("stays on the finished level after its last stage, with a link to the next level", async () => {
    stubApi(
      levels(["completed", "completed", "current", "locked", "locked", "locked"]),
      levels(["completed", "completed", "completed", "current", "locked", "locked"]),
    );
    await act(async () => render(<LevelList />));
    const submit = screen.getByRole("button", { name: "Submit Solution" });
    submit.focus();
    await act(async () => fireEvent.click(submit));

    expect(screen.getByRole("heading", { level: 2, name: "The City Gate" })).toBeTruthy();
    expect(screen.getByText("Ending c")).toBeTruthy();
    expect(submit).toBe(document.activeElement);
    expect(screen.getByRole("link", { name: "Go to Level 2, Stage 1: Title d" }).getAttribute("href")).toBe("/levels/L2");
    expect(screen.getByRole("link", { name: "Next level: Coin Street" })).toBeTruthy();
  });

  it("says the story is complete when every stage is done", async () => {
    stubApi(levels(["completed", "completed", "completed", "completed", "completed", "completed"]));
    await act(async () => render(<LevelList />));
    expect(screen.getByText(/Story complete\./)).toBeTruthy();
    expect(screen.getByText("6 of 6 stages complete")).toBeTruthy();
  });
});

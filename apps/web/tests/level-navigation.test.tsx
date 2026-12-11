import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RunResult } from "@project/domain/challenge";

vi.mock("@/components/CodeEditor", () => ({
  CodeEditor: ({ value, onChange }: { value: string; onChange: (value: string) => void }) => (
    <textarea aria-label="Your Solution" value={value} onChange={(event) => onChange(event.target.value)} />
  ),
}));
vi.mock("@/lib/run-in-worker", () => ({ runInWorker: vi.fn() }));

const { LevelList } = await import("@/components/LevelList");
const { runInWorker } = await import("@/lib/run-in-worker");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const levels = [
  {
    id: "level-one",
    title: "First level",
    storyText: "The story begins.",
    codingChallenge: "Return hello.",
    starterCode: "function greet() {}",
    challengeTests: { functionName: "greet", cases: [{ args: [], expected: "hello" }] },
    order: 1,
  },
  {
    id: "level-two",
    title: "Second level",
    storyText: "The story continues.",
    codingChallenge: "Count the coins.",
    starterCode: "function add(a, b) {}",
    challengeTests: { functionName: "add", cases: [{ args: [1, 2], expected: 3 }] },
    order: 2,
  },
];

describe("level navigation", () => {
  it("shows the next arrow only after all challenge tests pass", async () => {
    const failed: RunResult = {
      passed: false,
      cases: [{ passed: false, args: "[]", expected: '"hello"', actual: "undefined" }],
    };
    const passed: RunResult = {
      passed: true,
      cases: [{ passed: true, args: "[]", expected: '"hello"', actual: '"hello"' }],
    };
    vi.mocked(runInWorker).mockResolvedValueOnce(failed).mockResolvedValueOnce(passed);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ levels }) }));

    render(<LevelList />);
    await screen.findByText("The story begins.");
    expect(screen.queryByRole("link", { name: "Next level: Second level" })).toBeNull();

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Run tests" })));
    expect(screen.queryByRole("link", { name: "Next level: Second level" })).toBeNull();

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Run tests" })));
    expect(screen.getByRole("link", { name: "Next level: Second level" }).getAttribute("href")).toBe(
      "/levels/level-two",
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Your Solution" }), {
      target: { value: "function greet() { return 'edited'; }" },
    });
    expect(screen.queryByRole("link", { name: "Next level: Second level" })).toBeNull();
    expect(screen.queryByText(/Preview only|Locked/)).toBeNull();
  });
});
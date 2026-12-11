// Readable font and Sound effects switches, and the success chime, found by
// role and name. Behavior: docs/specs/accessibility/display-preferences.md
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RunResult } from "@project/domain/challenge";

vi.mock("@/components/CodeEditor", () => ({
  CodeEditor: ({ value, onChange, labelledBy }: { value: string; onChange: (v: string) => void; labelledBy: string }) => (
    <textarea aria-labelledby={labelledBy} value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));
vi.mock("@/lib/run-in-worker", () => ({ runTests: vi.fn(), preloadPython: vi.fn() }));

const { DisplaySettings } = await import("@/components/DisplaySettings");
const { SubmissionForm } = await import("@/components/SubmissionForm");
const { LanguageProvider } = await import("@/components/LanguageProvider");
const { APPLY_FONT_BEFORE_PAINT } = await import("@/lib/preferences");
const { runTests } = await import("@/lib/run-in-worker");

// A stand-in for Web Audio that counts the notes played.
let notes = 0;
class FakeAudioContext {
  currentTime = 0;
  destination = {};
  resume() {
    return Promise.resolve();
  }
  createOscillator() {
    return { type: "", frequency: { value: 0 }, connect: (n: unknown) => n, start: () => notes++, stop: () => {} };
  }
  createGain() {
    const node = {
      gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
      connect: (n: unknown) => n,
    };
    return node;
  }
}

beforeEach(() => {
  notes = 0;
  window.localStorage.clear();
  delete document.documentElement.dataset.font;
  vi.stubGlobal("AudioContext", FakeAudioContext);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.mocked(runTests).mockReset();
});

describe("display settings", () => {
  it("starts with the storybook font and sound on", async () => {
    await act(async () => render(<DisplaySettings />));
    expect(screen.getByRole("switch", { name: "Readable font" }).getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("switch", { name: "Sound effects" }).getAttribute("aria-checked")).toBe("true");
    expect(document.documentElement.dataset.font).toBeUndefined();
  });

  it("switches the whole page to the readable font, remembers it, and keeps focus", async () => {
    await act(async () => render(<DisplaySettings />));
    const font = screen.getByRole("switch", { name: "Readable font" });
    font.focus();
    fireEvent.click(font);
    expect(font.getAttribute("aria-checked")).toBe("true");
    expect(document.documentElement.dataset.font).toBe("readable");
    expect(window.localStorage.getItem("storycode.readableFont")).toBe("on");
    expect(document.activeElement).toBe(font);

    fireEvent.click(font);
    expect(font.getAttribute("aria-checked")).toBe("false");
    expect(document.documentElement.dataset.font).toBeUndefined();
  });

  it("loads saved choices after a reload", async () => {
    window.localStorage.setItem("storycode.readableFont", "on");
    window.localStorage.setItem("storycode.soundEffects", "off");
    await act(async () => render(<DisplaySettings />));
    expect(screen.getByRole("switch", { name: "Readable font" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("switch", { name: "Sound effects" }).getAttribute("aria-checked")).toBe("false");
  });

  it("applies a saved readable font before the first paint", () => {
    window.localStorage.setItem("storycode.readableFont", "on");
    new Function(APPLY_FONT_BEFORE_PAINT)();
    expect(document.documentElement.dataset.font).toBe("readable");
  });

  it("still works when storage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    await act(async () => render(<DisplaySettings />));
    const font = screen.getByRole("switch", { name: "Readable font" });
    fireEvent.click(font);
    expect(font.getAttribute("aria-checked")).toBe("true");
    expect(document.documentElement.dataset.font).toBe("readable");
  });
});

describe("success chime", () => {
  const tests = {
    functionName: "greet",
    signature: { params: [{ name: "name", type: "string" }], returns: "string" },
    cases: [{ args: ["Ada"], expected: "Hello, Ada!" }, { args: ["Bo"], expected: "Hello, Bo!" }],
  };
  const allPass: RunResult = { passed: true, cases: [{ passed: true, args: '"Ada"', expected: '"Hello, Ada!"' }] };
  const partial: RunResult = {
    passed: false,
    cases: [
      { passed: true, args: '"Ada"', expected: '"Hello, Ada!"' },
      { passed: false, args: '"Bo"', expected: '"Hello, Bo!"', actual: '"Hi"' },
    ],
  };

  function renderForm() {
    return render(
      <LanguageProvider initial="python">
        <SubmissionForm stageId="st1" starterCode={null} challengeTests={tests} />
      </LanguageProvider>,
    );
  }

  it("plays when every test passes, alongside the text announcement", async () => {
    vi.mocked(runTests).mockResolvedValue(allPass);
    renderForm();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Run tests" })));
    expect(notes).toBe(2);
    expect(screen.getByText("1 of 1 tests passed.")).toBeTruthy();
  });

  it("stays silent on a partial pass", async () => {
    vi.mocked(runTests).mockResolvedValue(partial);
    renderForm();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Run tests" })));
    expect(notes).toBe(0);
  });

  it("stays silent with sound effects off; the announcement is unchanged", async () => {
    window.localStorage.setItem("storycode.soundEffects", "off");
    vi.mocked(runTests).mockResolvedValue(allPass);
    renderForm();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Run tests" })));
    expect(notes).toBe(0);
    expect(screen.getByText("1 of 1 tests passed.")).toBeTruthy();
  });

  it("plays once for a passing submission", async () => {
    vi.mocked(runTests).mockResolvedValue(allPass);
    vi.stubGlobal("AudioContext", FakeAudioContext);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, status: 201, json: async () => ({ submission: {}, progress: null }) })),
    );
    renderForm();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Submit Solution" })));
    expect(screen.getByText(/Submitted — every test passed!/)).toBeTruthy();
    expect(notes).toBe(2);
  });

  it("does nothing, and shows no error, without Web Audio", async () => {
    vi.stubGlobal("AudioContext", undefined);
    vi.mocked(runTests).mockResolvedValue(allPass);
    renderForm();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Run tests" })));
    expect(screen.getByText("1 of 1 tests passed.")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

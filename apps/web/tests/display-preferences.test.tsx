import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RunResult } from "@project/domain/challenge";

vi.mock("@/components/CodeEditor", () => ({
  CodeEditor: ({
    value,
    onChange,
    labelledBy,
  }: {
    value: string;
    onChange: (value: string) => void;
    labelledBy: string;
  }) => (
    <textarea
      aria-labelledby={labelledBy}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));
vi.mock("@/lib/run-in-worker", () => ({ runInWorker: vi.fn() }));

const { AppearanceSettings } = await import("@/components/AppearanceSettings");
const { SubmissionForm } = await import("@/components/SubmissionForm");
const { runInWorker } = await import("@/lib/run-in-worker");
const { APPLY_FONT_BEFORE_PAINT } = await import("@/lib/preferences");

let notesPlayed = 0;

class FakeAudioNode {
  connect(_destination: unknown) {
    return this;
  }
}

class FakeOscillator extends FakeAudioNode {
  type = "sine";
  frequency = { value: 0 };

  start() {
    notesPlayed += 1;
  }

  stop() {}
}

class FakeGain extends FakeAudioNode {
  gain = {
    setValueAtTime() {},
    exponentialRampToValueAtTime() {},
  };
}

class FakeAudioContext {
  currentTime = 0;
  destination = new FakeAudioNode();
  state: AudioContextState = "running";

  createOscillator() {
    return new FakeOscillator();
  }

  createGain() {
    return new FakeGain();
  }

  resume() {
    return Promise.resolve();
  }
}

const challengeTests = {
  functionName: "greet",
  cases: [{ args: ["Ada"], expected: "Hello, Ada!" }],
};

const allPass: RunResult = {
  passed: true,
  cases: [{ passed: true, args: '"Ada"', expected: '"Hello, Ada!"' }],
};

const partialPass: RunResult = {
  passed: false,
  cases: [
    { passed: true, args: '"Ada"', expected: '"Hello, Ada!"' },
    { passed: false, args: '"Grace"', expected: '"Hello, Grace!"', actual: '"Hi Grace"' },
  ],
};

function stubSuccessfulSave() {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) }),
  );
}

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.font;
  notesPlayed = 0;
  vi.stubGlobal("AudioContext", FakeAudioContext);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.mocked(runInWorker).mockReset();
});

describe("appearance accessibility preferences", () => {
  it("applies and remembers the readable font toggle", () => {
    render(<AppearanceSettings />);
    fireEvent.click(screen.getByText("Appearance"));

    const readableFont = screen.getByRole("checkbox", { name: /Readable font/ });
    expect(readableFont).toHaveProperty("checked", false);

    fireEvent.click(readableFont);
    expect(readableFont).toHaveProperty("checked", true);
    expect(document.documentElement.dataset.font).toBe("readable");
    expect(window.localStorage.getItem("storycode.readableFont")).toBe("on");
  });

  it("remembers when success sound is disabled", () => {
    render(<AppearanceSettings />);
    fireEvent.click(screen.getByText("Appearance"));

    const sound = screen.getByRole("checkbox", { name: /Success sound/ });
    expect(sound).toHaveProperty("checked", true);
    fireEvent.click(sound);

    expect(sound).toHaveProperty("checked", false);
    expect(window.localStorage.getItem("storycode.soundEffects")).toBe("off");
  });

  it("restores saved preferences and applies readable font before paint", () => {
    window.localStorage.setItem("storycode.readableFont", "on");
    window.localStorage.setItem("storycode.soundEffects", "off");
    new Function(APPLY_FONT_BEFORE_PAINT)();

    render(<AppearanceSettings />);
    fireEvent.click(screen.getByText("Appearance"));

    expect(document.documentElement.dataset.font).toBe("readable");
    expect(screen.getByRole("checkbox", { name: /Readable font/ })).toHaveProperty(
      "checked",
      true,
    );
    expect(screen.getByRole("checkbox", { name: /Success sound/ })).toHaveProperty(
      "checked",
      false,
    );
  });
});

describe("success chime", () => {
  it("plays when all tests pass and keeps the text result", async () => {
    vi.mocked(runInWorker).mockResolvedValue(allPass);
    stubSuccessfulSave();
    render(
      <SubmissionForm
        levelId="lvl1"
        starterCode="function greet(name) {}"
        challengeTests={challengeTests}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Run tests" }));
    });

    expect(notesPlayed).toBe(2);
    expect(screen.getByText("1 of 1 tests passed.")).toBeTruthy();
  });

  it("does not play when some tests fail", async () => {
    vi.mocked(runInWorker).mockResolvedValue(partialPass);
    render(
      <SubmissionForm
        levelId="lvl1"
        starterCode="function greet(name) {}"
        challengeTests={challengeTests}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Run tests" }));
    });

    expect(notesPlayed).toBe(0);
    expect(screen.getByText("1 of 2 tests passed.")).toBeTruthy();
  });

  it("keeps passing results silent when sound is disabled", async () => {
    window.localStorage.setItem("storycode.soundEffects", "off");
    vi.mocked(runInWorker).mockResolvedValue(allPass);
    stubSuccessfulSave();
    render(
      <SubmissionForm
        levelId="lvl1"
        starterCode="function greet(name) {}"
        challengeTests={challengeTests}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Run tests" }));
    });

    expect(notesPlayed).toBe(0);
    expect(screen.getByText("1 of 1 tests passed.")).toBeTruthy();
  });

  it("plays on a passing submission", async () => {
    vi.mocked(runInWorker).mockResolvedValue(allPass);
    stubSuccessfulSave();
    render(
      <SubmissionForm
        levelId="lvl1"
        starterCode="function greet(name) {}"
        challengeTests={challengeTests}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Submit Solution" }));
    });

    expect(notesPlayed).toBe(2);
    expect(screen.getByText("Submitted — every test passed!")).toBeTruthy();
  });
});

import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RunResult } from "@project/domain/challenge";
import { TestResults } from "@/components/TestResults";

// SubmissionForm's editor (CodeMirror) and worker runner need a real
// browser; stand them in so the form's own behavior can be tested in jsdom.
vi.mock("@/components/CodeEditor", () => ({
  CodeEditor: ({ value, onChange, labelledBy }: { value: string; onChange: (v: string) => void; labelledBy: string }) => (
    <textarea aria-labelledby={labelledBy} value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));
vi.mock("@/lib/run-in-worker", () => ({ runTests: vi.fn(), preloadPython: vi.fn() }));

const { SubmissionForm } = await import("@/components/SubmissionForm");
const { LanguageProvider } = await import("@/components/LanguageProvider");
const { LanguagePicker } = await import("@/components/LanguagePicker");
const { runTests } = await import("@/lib/run-in-worker");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.mocked(runTests).mockReset();
});

const oneOfThree: RunResult = {
  passed: false,
  cases: [
    { passed: true, args: '"Ada"', expected: '"Hello, Ada!"', actual: '"Hello, Ada!"' },
    { passed: false, args: '"Grace"', expected: '"Hello, Grace!"', actual: '"Hi Grace"' },
    { passed: false, args: '"World"', expected: '"Hello, World!"', error: "Error: nope" },
  ],
};
const allPass: RunResult = { passed: true, cases: [{ passed: true, args: '"Ada"', expected: '"Hello, Ada!"' }] };

const greetTests = {
  functionName: "greet",
  signature: { params: [{ name: "name", type: "string" }], returns: "string" },
  cases: [
    { args: ["Ada"], expected: "Hello, Ada!" },
    { args: ["Grace"], expected: "Hello, Grace!" },
    { args: ["World"], expected: "Hello, World!" },
  ],
};

function renderForm(props: Partial<Parameters<typeof SubmissionForm>[0]> = {}) {
  return render(
    <LanguageProvider initial="python">
      <LanguagePicker />
      <SubmissionForm stageId="st1" starterCode={null} challengeTests={greetTests} {...props} />
    </LanguageProvider>,
  );
}

/** [form outcome, test results] — the two live regions inside the form. */
const formRegions = () => {
  const [, outcome, results] = screen.getAllByRole("status"); // [0] is the language picker's
  return { outcome, results };
};
describe("TestResults", () => {
  it("keeps one live region from the first render and announces into it", () => {
    const { rerender } = render(<TestResults running={false} result={null} functionName="greet" />);
    const region = screen.getByRole("status");
    expect(region.textContent).toBe("");

    rerender(<TestResults running result={null} functionName="greet" />);
    expect(screen.getByRole("status")).toBe(region);
    expect(region.textContent).toBe("Running tests…");

    rerender(<TestResults running={false} result={oneOfThree} functionName="greet" />);
    expect(screen.getByRole("status")).toBe(region);
    expect(region.textContent).toBe("1 of 3 tests passed.");
  });

  it("states pass/fail in text for each case, not only with an icon", () => {
    render(<TestResults running={false} result={oneOfThree} functionName="greet" />);
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items.map((li) => li.textContent?.replace(/^[✓✗]\s*/, ""))).toEqual([
      'Passed: greet("Ada")',
      'Failed: greet("Grace")expected: "Hello, Grace!"got: "Hi Grace"',
      'Failed: greet("World")expected: "Hello, World!"error: Error: nope',
    ]);
  });
});

describe("SubmissionForm test feedback", () => {
  it("names the language in the editor's label and starts with that language's starter code", () => {
    renderForm();
    const editor = screen.getByRole("textbox", { name: "Your solution (Python)" }) as HTMLTextAreaElement;
    expect(editor.value).toBe("def greet(name: str) -> str:\n    # your code here\n    pass\n");
  });

  it("switches language from the picker and keeps each language's draft", () => {
    renderForm();
    const editor = () => screen.getByRole("textbox", { name: /Your solution/ }) as HTMLTextAreaElement;
    fireEvent.change(editor(), { target: { value: "def greet(n):\n    return n" } });

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    fireEvent.click(screen.getByRole("radio", { name: "JavaScript" }));
    expect(screen.getByRole("textbox", { name: "Your solution (JavaScript)" })).toBe(editor());
    expect(editor().value).toContain("function greet(name) {");

    fireEvent.click(screen.getByRole("radio", { name: "Python" }));
    expect(editor().value).toBe("def greet(n):\n    return n");
  });

  it("runs the tests in the chosen language and says Loading Python first", async () => {
    let ready!: () => void;
    vi.mocked(runTests).mockImplementation(async (_lang, _code, _tests, onPhase) => {
      onPhase?.("loading");
      await new Promise<void>((resolve) => (ready = resolve));
      onPhase?.("running");
      return oneOfThree;
    });
    renderForm();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Run tests" })));
    expect(vi.mocked(runTests).mock.calls[0][0]).toBe("python");
    expect(formRegions().results.textContent).toBe("Loading Python…");
    await act(async () => ready());
    expect(formRegions().results.textContent).toBe("1 of 3 tests passed.");
  });

  it("sends the lightweight model preference and language with AI assistance, and announces the answer", async () => {
    vi.mocked(runTests).mockResolvedValue(oneOfThree);
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ answer: "Try another input." }) });
    vi.stubGlobal("fetch", fetchMock);
    renderForm();

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Run tests" })));
    // The answer's live region is in the page before the answer arrives.
    const answerRegion = screen.getAllByRole("status").at(-1)!;
    expect(answerRegion.textContent).toBe("");
    fireEvent.click(screen.getByRole("checkbox", { name: "Use Phi-4 mini (lighter)" }));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Small nudge" })));

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ useLightweightModel: true, language: "python" });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/ai/assist");
    expect(screen.getAllByRole("status").at(-1)).toBe(answerRegion);
    expect(answerRegion.textContent).toBe("Try another input.");
  });

  it("keeps focus on Run tests while running, then announces the result", async () => {
    let finish!: (r: RunResult) => void;
    vi.mocked(runTests).mockImplementation((_l, _c, _t, onPhase) => {
      onPhase?.("running");
      return new Promise((resolve) => (finish = resolve));
    });
    renderForm();

    const runButton = screen.getByRole("button", { name: "Run tests" });
    const { results } = formRegions();
    runButton.focus();
    fireEvent.click(runButton);

    // Busy, but still focusable: aria-disabled, never native disabled.
    expect(runButton).toBe(document.activeElement);
    expect(runButton).not.toHaveProperty("disabled", true);
    expect(runButton.getAttribute("aria-disabled")).toBe("true");
    expect(results.textContent).toBe("Running tests…");

    await act(async () => finish(oneOfThree));

    expect(runButton).toBe(document.activeElement);
    expect(runButton.getAttribute("aria-disabled")).toBeNull();
    expect(formRegions().results).toBe(results);
    expect(results.textContent).toBe("1 of 3 tests passed.");
  });

  it("keeps Submit focusable and aria-disabled while submitting", async () => {
    let finish!: (r: RunResult) => void;
    vi.mocked(runTests).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ submission: {} }) }));
    renderForm();
    const submit = screen.getByRole("button", { name: "Submit Solution" });
    submit.focus();
    fireEvent.click(submit);

    expect(submit).not.toHaveProperty("disabled", true);
    expect(submit.getAttribute("aria-disabled")).toBe("true");
    expect(submit).toBe(document.activeElement);
    await act(async () => finish(oneOfThree));
  });

  it("announces what a passing submission unlocked and reports the progress", async () => {
    vi.mocked(runTests).mockResolvedValue(allPass);
    const progress = { stageCompleted: true, levelCompleted: false, next: { id: "s2", levelOrder: 1, stageOrder: 2, title: "Open Up!" } };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ submission: {}, progress }) });
    vi.stubGlobal("fetch", fetchMock);
    const onSubmitted = vi.fn();
    renderForm({ onSubmitted });
    const submit = screen.getByRole("button", { name: "Submit Solution" });
    submit.focus();
    await act(async () => fireEvent.click(submit));

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ stageId: "st1", language: "python", isPassed: true });
    expect(formRegions().outcome.textContent).toBe("Submitted — every test passed! Stage complete — Stage 2 is unlocked.");
    expect(onSubmitted).toHaveBeenCalledWith(progress);
    expect(submit).toBe(document.activeElement);
  });

  it("puts the results after the buttons in reading order", async () => {
    vi.mocked(runTests).mockResolvedValue(oneOfThree);
    renderForm();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Run tests" })));

    const submit = screen.getByRole("button", { name: "Submit Solution" });
    const list = screen.getByRole("list");
    expect(submit.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("announces a plain-language error when the network is down, focus stays on Submit", async () => {
    vi.mocked(runTests).mockResolvedValue(oneOfThree);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    renderForm();
    const submit = screen.getByRole("button", { name: "Submit Solution" });
    const { outcome } = formRegions();
    submit.focus();
    await act(async () => fireEvent.click(submit));

    expect(outcome.textContent).toBe("Network request failed, please check your connection");
    expect(submit).toBe(document.activeElement);
  });

  it("clears results silently when the code is edited", async () => {
    vi.mocked(runTests).mockResolvedValue(oneOfThree);
    renderForm();
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Run tests" })));
    const { results } = formRegions();
    expect(results.textContent).toBe("1 of 3 tests passed.");

    fireEvent.change(screen.getByRole("textbox", { name: /Your solution/ }), { target: { value: "x" } });
    expect(results.textContent).toBe("");
    expect(screen.queryByRole("list")).toBeNull();
  });
});

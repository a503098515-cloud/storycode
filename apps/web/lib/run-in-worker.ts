// Runs challenge tests off the main thread and enforces the time limit.
// JavaScript gets a fresh worker per run. Python reuses one warm worker
// (public/python-worker.mjs),
// because loading Pyodide takes seconds; a run that times out terminates it
// and the next run starts a new one. The clock starts once the worker is
// ready, so a slow download isn't blamed on the player's code.
import {
  PYTHON_HARNESS,
  failAll,
  gradePythonOutput,
  pythonRequest,
  type ChallengeTestsInput,
  type Language,
  type RunResult,
} from "@project/domain/challenge";
import type { WorkerMessage } from "./challenge.worker";

/** Messages from public/python-worker.mjs. */
type PythonMessage = { type: "ready" } | { type: "loadError" } | { type: "output"; id: number; output: string };

export const RUN_TIME_LIMIT_MS = 2000;
const JS_START_LIMIT_MS = 15000;
const PYTHON_START_LIMIT_MS = 90000;

export type RunPhase = "loading" | "running";

const tooLong = `Your code took longer than ${RUN_TIME_LIMIT_MS / 1000} seconds, so it was stopped. Check for a loop that never ends.`;

export function runTests(
  language: Language,
  code: string,
  tests: ChallengeTestsInput,
  onPhase: (phase: RunPhase) => void = () => {},
): Promise<RunResult> {
  return language === "python" ? runPython(code, tests, onPhase) : runJavaScript(code, tests, onPhase);
}

function runJavaScript(code: string, tests: ChallengeTestsInput, onPhase: (phase: RunPhase) => void): Promise<RunResult> {
  onPhase("running");
  return new Promise((resolve) => {
    const worker = new Worker(new URL("./challenge.worker.ts", import.meta.url), { type: "module" });
    let timer = setTimeout(
      () => finish(failAll(tests, "The test runner didn't start. Reload the page and try again.")),
      JS_START_LIMIT_MS,
    );

    function finish(result: RunResult) {
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    }

    worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
      if (event.data.type === "ready") {
        clearTimeout(timer);
        timer = setTimeout(() => finish(failAll(tests, tooLong)), RUN_TIME_LIMIT_MS);
        worker.postMessage({ code, tests });
      } else {
        finish(event.data.result);
      }
    };
    worker.onerror = (event) => {
      event.preventDefault();
      finish(failAll(tests, "The test runner failed to start. Reload the page and try again."));
    };
  });
}

interface PythonWorker {
  worker: Worker;
  ready: Promise<boolean>;
  isReady: boolean;
}

let python: PythonWorker | null = null;
let nextId = 1;

function discardPython() {
  python?.worker.terminate();
  python = null;
}

function getPython(): PythonWorker {
  if (python) return python;
  // A static module worker, not bundled: see the comment in that file.
  const worker = new Worker("/python-worker.mjs", { type: "module" });
  const entry: PythonWorker = { worker, isReady: false, ready: Promise.resolve(false) };
  entry.ready = new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(false), PYTHON_START_LIMIT_MS);
    const onMessage = (event: MessageEvent<PythonMessage>) => {
      if (event.data.type === "ready" || event.data.type === "loadError") {
        clearTimeout(timer);
        worker.removeEventListener("message", onMessage);
        entry.isReady = event.data.type === "ready";
        resolve(entry.isReady);
      }
    };
    worker.addEventListener("message", onMessage);
    worker.addEventListener("error", (event) => {
      event.preventDefault();
      clearTimeout(timer);
      resolve(false);
    });
  });
  python = entry;
  return entry;
}

/** Starts downloading Python in the background, so the first run is faster. */
export function preloadPython(): void {
  void getPython();
}

async function runPython(code: string, tests: ChallengeTestsInput, onPhase: (phase: RunPhase) => void): Promise<RunResult> {
  const entry = getPython();
  if (!entry.isReady) onPhase("loading");
  if (!(await entry.ready)) {
    discardPython();
    return failAll(tests, "Python couldn't load. Check your connection and try again.", "python");
  }
  onPhase("running");

  const id = nextId++;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      entry.worker.removeEventListener("message", onMessage);
      discardPython();
      resolve(failAll(tests, tooLong, "python"));
    }, RUN_TIME_LIMIT_MS);

    function onMessage(event: MessageEvent<PythonMessage>) {
      if (event.data.type === "output" && event.data.id === id) {
        clearTimeout(timer);
        entry.worker.removeEventListener("message", onMessage);
        resolve(gradePythonOutput(tests, event.data.output));
      }
    }
    entry.worker.addEventListener("message", onMessage);
    entry.worker.postMessage({ id, harness: PYTHON_HARNESS, code, ...pythonRequest(tests) });
  });
}

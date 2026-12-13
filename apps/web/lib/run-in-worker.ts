// Runs challenge tests in a fresh Web Worker and enforces the time limit.
// The clock starts when the worker reports ready, so a slow first load in
// dev isn't blamed on the player's code.
import {
  failAll,
  type ChallengeLanguage,
  type ChallengeTestsInput,
  type RunResult,
} from "@project/domain/challenge";

export const RUN_TIME_LIMIT_MS = 2000;
const START_TIME_LIMIT_MS = 15000;
const PYTHON_START_TIME_LIMIT_MS = 60000;

type WorkerMessage =
  | { type: "ready" }
  | { type: "initialization-error"; message: string }
  | { type: "result"; result: RunResult };

export function runInWorker(
  code: string,
  tests: ChallengeTestsInput,
  language: ChallengeLanguage = "javascript",
): Promise<RunResult> {
  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker("/challenge.worker.mjs", { type: "module" });
    } catch {
      resolve(failAll(tests, "The test runner failed to start. Reload the page and try again."));
      return;
    }
    let timer = setTimeout(
      () =>
        finish(
          failAll(
            tests,
            `${language === "python" ? "Python" : "JavaScript"} could not start. Reload the page and try again.`,
          ),
        ),
      language === "python" ? PYTHON_START_TIME_LIMIT_MS : START_TIME_LIMIT_MS,
    );
    let started = false;

    function finish(result: RunResult) {
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    }

    worker.onmessage = (event: MessageEvent<WorkerMessage>) => {
      if (event.data.type === "ready") {
        if (started) return;
        started = true;
        clearTimeout(timer);
        timer = setTimeout(
          () =>
            finish(
              failAll(
                tests,
                `Your code took longer than ${RUN_TIME_LIMIT_MS / 1000} seconds, so it was stopped. Check for a loop that never ends.`,
              ),
            ),
          RUN_TIME_LIMIT_MS,
        );
        worker.postMessage({ type: "run", code, tests });
      } else if (event.data.type === "initialization-error") {
        finish(failAll(tests, event.data.message));
      } else {
        finish(event.data.result);
      }
    };
    worker.onerror = (event) => {
      event.preventDefault();
      finish(failAll(tests, "The test runner failed to start. Reload the page and try again."));
    };
    worker.postMessage({ type: "initialize", language });
  });
}

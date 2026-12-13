// Web Worker entry: runs a player's code against a level's tests off the main
// thread, so the page can terminate it on timeout. See ADR-0012.
import {
  failAll,
  runChallengeTests,
  type ChallengeLanguage,
  type ChallengeTestsInput,
  type RunResult,
} from "@project/domain/challenge";
import {
  blockPythonNetworkApis,
  loadPythonRuntime,
  runPythonChallengeTests,
} from "./python-challenge";

export type WorkerRequest =
  | { type: "initialize"; language: ChallengeLanguage }
  | { type: "run"; code: string; tests: ChallengeTestsInput };
export type WorkerMessage =
  | { type: "ready" }
  | { type: "initialization-error"; message: string }
  | { type: "result"; result: RunResult };

// The app's tsconfig uses the DOM lib, so type the worker global by hand.
const scope = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage: (message: WorkerMessage) => void;
};
const post = scope.postMessage.bind(scope);
let language: ChallengeLanguage | null = null;
let pythonRuntime: Awaited<ReturnType<typeof loadPythonRuntime>> | null = null;

scope.onmessage = async (event) => {
  if (event.data.type === "initialize") {
    language = event.data.language;
    if (language === "python") {
      try {
        pythonRuntime = await loadPythonRuntime();
        blockPythonNetworkApis();
      } catch (error) {
        console.error("Could not initialize the Python runtime", error);
        post({
          type: "initialization-error",
          message: "Python could not start. Check the connection and try again.",
        });
        return;
      }
    }
    post({ type: "ready" });
    return;
  }

  const { code, tests } = event.data;
  let result: RunResult;
  try {
    if (language === "python" && pythonRuntime) {
      result = runPythonChallengeTests(pythonRuntime, code, tests);
    } else if (language === "javascript") {
      result = runChallengeTests(code, tests);
    } else {
      result = failAll(tests, "The selected language runtime was not initialized.");
    }
  } catch {
    result = failAll(tests, "The test runner crashed while checking your code.");
  }
  post({ type: "result", result });
};

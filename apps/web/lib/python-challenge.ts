import {
  deepEqual,
  failAll,
  formatArgs,
  formatValue,
  type ChallengeTestsInput,
  type RunResult,
} from "@project/domain/challenge";

interface PythonRuntime {
  globals: {
    set(name: string, value: string): void;
  };
  runPython(source: string): unknown;
}

interface PythonModule {
  loadPyodide(options: { indexURL: string }): Promise<PythonRuntime>;
}

export async function loadPythonRuntime(): Promise<PythonRuntime> {
  const runtimeUrl = new URL("/pyodide/pyodide.mjs", self.location.origin).href;
  const runtime = (await import(
    /* webpackIgnore: true */ runtimeUrl
  )) as PythonModule;

  return runtime.loadPyodide({
    indexURL: new URL("/pyodide/", self.location.origin).href,
  });
}

export function blockPythonNetworkApis() {
  for (const api of [
    "fetch",
    "XMLHttpRequest",
    "WebSocket",
    "EventSource",
    "importScripts",
    "Worker",
    "SharedWorker",
    "BroadcastChannel",
    "postMessage",
  ]) {
    Object.defineProperty(self, api, {
      configurable: false,
      writable: false,
      value: undefined,
    });
  }
}

export function runPythonChallengeTests(
  runtime: PythonRuntime,
  code: string,
  tests: ChallengeTestsInput,
): RunResult {
  try {
    runtime.globals.set("__challenge_source", code);
    runtime.globals.set("__challenge_function_name", tests.functionName);
    runtime.runPython(`
import json as __challenge_json
__challenge_namespace = {}
exec(compile(__challenge_source, "<solution>", "exec"), __challenge_namespace)
__challenge_function = __challenge_namespace.get(__challenge_function_name)
if not callable(__challenge_function):
    raise TypeError(f"\`{__challenge_function_name}\` is not defined as a function")
`);
  } catch (error) {
    return failAll(tests, describePythonError(error));
  }

  const cases = tests.cases.map((testCase) => {
    const base = {
      args: formatArgs(testCase.args),
      expected: formatValue(testCase.expected),
    };

    try {
      runtime.globals.set("__challenge_args_json", JSON.stringify(testCase.args));
      const serializedActual = runtime.runPython(`
__challenge_json.dumps(
    __challenge_function(*__challenge_json.loads(__challenge_args_json)),
    separators=(",", ":"),
    ensure_ascii=False,
    allow_nan=False,
)
`);
      if (typeof serializedActual !== "string") {
        throw new Error("Python returned a value that could not be serialized");
      }

      const actual: unknown = JSON.parse(serializedActual);
      return {
        ...base,
        passed: deepEqual(actual, testCase.expected),
        actual: formatValue(actual),
      };
    } catch (error) {
      return { ...base, passed: false, error: describePythonError(error) };
    }
  });

  return { passed: cases.every(({ passed }) => passed), cases };
}

function describePythonError(error: unknown): string {
  return error instanceof Error
    ? `${error.name}: ${error.message}`
    : `Python error: ${String(error)}`;
}

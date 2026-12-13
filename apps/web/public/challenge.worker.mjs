const post = self.postMessage.bind(self);
let language = null;
let pythonRuntime = null;

self.onmessage = async (event) => {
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
  let result;
  try {
    if (language === "python" && pythonRuntime) {
      result = runPythonChallengeTests(pythonRuntime, code, tests);
    } else if (language === "javascript") {
      result = runJavaScriptChallengeTests(code, tests);
    } else {
      result = failAll(tests, "The selected language runtime was not initialized.");
    }
  } catch {
    result = failAll(tests, "The test runner crashed while checking your code.");
  }
  post({ type: "result", result });
};

async function loadPythonRuntime() {
  const runtimeUrl = new URL("/pyodide/pyodide.mjs", self.location.origin).href;
  const runtime = await import(runtimeUrl);
  return runtime.loadPyodide({
    indexURL: new URL("/pyodide/", self.location.origin).href,
  });
}

function runJavaScriptChallengeTests(code, tests) {
  const { functionName } = tests;
  let fn;
  try {
    const factory = new Function(
      `"use strict";\n${code}\n;return typeof ${functionName} === "function" ? ${functionName} : undefined;`,
    );
    fn = factory();
  } catch (error) {
    return failAll(tests, describeJavaScriptError(error));
  }

  if (typeof fn !== "function") {
    return failAll(tests, `\`${functionName}\` is not defined as a function`);
  }

  const cases = tests.cases.map((testCase) => {
    const base = {
      args: formatArgs(testCase.args),
      expected: formatValue(testCase.expected),
    };
    try {
      const actual = fn(...structuredClone(testCase.args));
      return {
        ...base,
        passed: deepEqual(actual, testCase.expected),
        actual: formatValue(actual),
      };
    } catch (error) {
      return { ...base, passed: false, error: describeJavaScriptError(error) };
    }
  });
  return { passed: cases.every(({ passed }) => passed), cases };
}

function runPythonChallengeTests(runtime, code, tests) {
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
      const actual = JSON.parse(serializedActual);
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

function blockPythonNetworkApis() {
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

function failAll(tests, error) {
  return {
    passed: false,
    cases: tests.cases.map((testCase) => ({
      passed: false,
      args: formatArgs(testCase.args),
      expected: formatValue(testCase.expected),
      error,
    })),
  };
}

function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((value, index) => deepEqual(value, b[index]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const aKeys = Object.keys(a);
    const bKeys = Object.keys(b);
    return aKeys.length === bKeys.length && aKeys.every((key) => Object.hasOwn(b, key) && deepEqual(a[key], b[key]));
  }
  return false;
}

function formatArgs(args) {
  return args.map((value) => formatValue(value)).join(", ");
}

function formatValue(value, depth = 0) {
  if (depth > 4) return "…";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "bigint") return `${value}n`;
  if (typeof value === "function") return "[Function]";
  if (value === null || typeof value !== "object") return String(value);
  if (Array.isArray(value)) return `[${value.map((item) => formatValue(item, depth + 1)).join(", ")}]`;
  if (isPlainObject(value)) {
    const entries = Object.entries(value).map(([key, item]) => `${key}: ${formatValue(item, depth + 1)}`);
    return entries.length ? `{ ${entries.join(", ")} }` : "{}";
  }
  return Object.prototype.toString.call(value);
}

function describeJavaScriptError(error) {
  return error instanceof Error ? `${error.name}: ${error.message}` : `Thrown: ${formatValue(error)}`;
}

function describePythonError(error) {
  return error instanceof Error ? `${error.name}: ${error.message}` : `Python error: ${String(error)}`;
}

function isPlainObject(value) {
  if (value === null || typeof value !== "object") return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

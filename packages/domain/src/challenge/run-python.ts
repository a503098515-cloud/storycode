// Grades Python against a stage's ChallengeTests. The harness below runs
// inside Pyodide — in the browser, in apps/web/public/python-worker.mjs; in
// tests, in Node via runPythonTests — and gradePythonOutput turns its JSON
// into a RunResult. The caller enforces the time limit — see ADR-0015.
//
// The harness runs in Python so conversion and error text match what a
// learner sees in real Python: JSON args become Python values, the return
// value comes back as JSON (tuples become lists), and errors are the last
// traceback line with the player's line number.
import type { ChallengeTestsInput } from "../schemas/challenge";
import { deepEqual, failAll, formatArgs, formatValue, type CaseResult, type RunResult } from "./results";
import { functionNameFor } from "./signature";

/** The part of Pyodide's API the grader uses. */
export interface PyodideLike {
  runPython(code: string): unknown;
  globals: { get(name: string): unknown };
}

type PyCallable = ((...args: unknown[]) => string) & { destroy?: () => void };

type HarnessOutput =
  | { fatal: string }
  | { results: Array<{ value: unknown } | { repr: string } | { error: string }> };

export const PYTHON_HARNESS = String.raw`
import json as _sc_json
import traceback as _sc_traceback

def _sc_to_json(value):
    if value is None or isinstance(value, (bool, int, float, str)):
        return value
    if isinstance(value, (list, tuple)):
        return [_sc_to_json(item) for item in value]
    if isinstance(value, dict) and all(isinstance(key, str) for key in value):
        return {key: _sc_to_json(item) for key, item in value.items()}
    raise TypeError("not JSON")

def _sc_describe(exc):
    text = f"{type(exc).__name__}: {exc}" if str(exc) else type(exc).__name__
    for frame in reversed(_sc_traceback.extract_tb(exc.__traceback__)):
        if frame.filename == "<your code>":
            return f"{text} (line {frame.lineno})"
    return text

def _sc_run(code, name, cases_json):
    namespace = {"__name__": "__main__"}
    try:
        exec(compile(code, "<your code>", "exec"), namespace)
    except SyntaxError as exc:
        return _sc_json.dumps({"fatal": f"{type(exc).__name__}: {exc.msg} (line {exc.lineno})"})
    except BaseException as exc:
        return _sc_json.dumps({"fatal": _sc_describe(exc)})
    function = namespace.get(name)
    if not callable(function):
        return _sc_json.dumps({"fatal": f"\x60{name}\x60 is not defined as a function"})
    results = []
    for args in _sc_json.loads(cases_json):
        try:
            value = function(*args)
        except BaseException as exc:
            results.append({"error": _sc_describe(exc)})
            continue
        try:
            results.append({"value": _sc_to_json(value)})
        except Exception:
            results.append({"repr": repr(value)})
    return _sc_json.dumps({"results": results})
`;

/** What the Python side needs for one run: the function name and the cases' args as JSON. */
export function pythonRequest(tests: ChallengeTestsInput): { name: string; argsJson: string } {
  return {
    name: functionNameFor("python", tests.functionName),
    argsJson: JSON.stringify(tests.cases.map((c) => c.args)),
  };
}

/** Grades the JSON string that `_sc_run` returned. Pure — runs anywhere. */
export function gradePythonOutput(tests: ChallengeTestsInput, raw: string): RunResult {
  let output: HarnessOutput;
  try {
    output = JSON.parse(raw);
  } catch {
    return failAll(tests, "The test runner returned something unexpected.", "python");
  }
  if ("fatal" in output) return failAll(tests, output.fatal, "python");

  const cases = tests.cases.map((testCase, i): CaseResult => {
    const base = { args: formatArgs(testCase.args, "python"), expected: formatValue(testCase.expected, "python") };
    const outcome = output.results[i];
    if (!outcome) return { ...base, passed: false, error: "The test runner lost this result." };
    if ("error" in outcome) return { ...base, passed: false, error: outcome.error };
    if ("repr" in outcome) return { ...base, passed: false, actual: outcome.repr };
    return {
      ...base,
      passed: deepEqual(outcome.value, testCase.expected),
      actual: formatValue(outcome.value, "python"),
    };
  });

  return { passed: cases.every((c) => c.passed), cases };
}

const installed = new WeakSet<object>();

/** Installs the harness (once per instance), runs the code and grades it. */
export function runPythonTests(pyodide: PyodideLike, code: string, tests: ChallengeTestsInput): RunResult {
  if (!installed.has(pyodide)) {
    pyodide.runPython(PYTHON_HARNESS);
    installed.add(pyodide);
  }
  const { name, argsJson } = pythonRequest(tests);
  const run = pyodide.globals.get("_sc_run") as PyCallable;
  try {
    return gradePythonOutput(tests, run(code, name, argsJson));
  } finally {
    run.destroy?.();
  }
}

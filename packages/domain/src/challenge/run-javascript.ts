// Grades JavaScript against a stage's ChallengeTests. Pure and synchronous:
// the caller decides where it runs (a Web Worker in the browser, Node in
// tests) and enforces the time limit — see ADR-0012.
import type { ChallengeTestsInput } from "../schemas/challenge";
import { deepEqual, failAll, formatArgs, formatValue, type CaseResult, type RunResult } from "./results";
import { functionNameFor } from "./signature";

export function runJavaScriptTests(code: string, tests: ChallengeTestsInput): RunResult {
  const name = functionNameFor("javascript", tests.functionName);

  let fn: unknown;
  try {
    // The name is derived from a validated snake_case identifier, so it is
    // safe to splice in. `typeof` never throws for an undeclared name.
    const factory = new Function(`"use strict";\n${code}\n;return typeof ${name} === "function" ? ${name} : undefined;`);
    fn = factory();
  } catch (err) {
    return failAll(tests, describeError(err));
  }

  if (typeof fn !== "function") {
    return failAll(tests, `\`${name}\` is not defined as a function`);
  }

  const cases = tests.cases.map((testCase): CaseResult => {
    const base = { args: formatArgs(testCase.args), expected: formatValue(testCase.expected) };
    try {
      // Fresh copy so a function that mutates its input can't alter the test.
      const actual = (fn as (...a: unknown[]) => unknown)(...structuredClone(testCase.args));
      return { ...base, passed: deepEqual(actual, testCase.expected), actual: formatValue(actual) };
    } catch (err) {
      return { ...base, passed: false, error: describeError(err) };
    }
  });

  return { passed: cases.every((c) => c.passed), cases };
}

function describeError(err: unknown): string {
  return err instanceof Error ? `${err.name}: ${err.message}` : `Thrown: ${formatValue(err)}`;
}

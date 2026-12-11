// What a grader reports, plus the comparison and display helpers that every
// language shares. Display strings are plain text so results survive
// postMessage between a Web Worker and the page.
import type { ChallengeTestsInput } from "../schemas/challenge";
import type { Language } from "../schemas/language";

export interface CaseResult {
  passed: boolean;
  args: string;
  expected: string;
  actual?: string;
  error?: string;
}

export interface RunResult {
  passed: boolean;
  cases: CaseResult[];
}

/** Every case fails with one shared message (syntax error, missing function, timeout). */
export function failAll(tests: ChallengeTestsInput, error: string, language: Language = "javascript"): RunResult {
  return {
    passed: false,
    cases: tests.cases.map((c) => ({
      passed: false,
      args: formatArgs(c.args, language),
      expected: formatValue(c.expected, language),
      error,
    })),
  };
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const aKeys = Object.keys(a);
    const bKeys = Object.keys(b);
    return aKeys.length === bKeys.length && aKeys.every((k) => Object.hasOwn(b, k) && deepEqual(a[k], b[k]));
  }
  return false;
}

/** A value as the player's language would print it. */
export function formatValue(value: unknown, language: Language = "javascript", depth = 0): string {
  return language === "python" ? formatPython(value, depth) : formatJavaScript(value, depth);
}

export function formatArgs(args: unknown[], language: Language = "javascript"): string {
  return args.map((a) => formatValue(a, language)).join(", ");
}

function formatJavaScript(value: unknown, depth: number): string {
  if (depth > 4) return "…";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "bigint") return `${value}n`;
  if (typeof value === "function") return "[Function]";
  if (value === null || typeof value !== "object") return String(value);
  if (Array.isArray(value)) return `[${value.map((v) => formatJavaScript(v, depth + 1)).join(", ")}]`;
  if (isPlainObject(value)) {
    const entries = Object.entries(value).map(([k, v]) => `${k}: ${formatJavaScript(v, depth + 1)}`);
    return entries.length ? `{ ${entries.join(", ")} }` : "{}";
  }
  return Object.prototype.toString.call(value);
}

function formatPython(value: unknown, depth: number): string {
  if (depth > 4) return "…";
  if (typeof value === "string") return pythonString(value);
  if (value === true) return "True";
  if (value === false) return "False";
  if (value === null || value === undefined) return "None";
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return `[${value.map((v) => formatPython(v, depth + 1)).join(", ")}]`;
  if (isPlainObject(value)) {
    const entries = Object.entries(value).map(([k, v]) => `${pythonString(k)}: ${formatPython(v, depth + 1)}`);
    return `{${entries.join(", ")}}`;
  }
  return String(value);
}

/** Python's repr() of a str: single quotes unless the text has one and no double quote. */
function pythonString(text: string): string {
  const quote = text.includes("'") && !text.includes('"') ? '"' : "'";
  const body = text
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/\t/g, "\\t")
    .replace(new RegExp(quote, "g"), `\\${quote}`);
  return `${quote}${body}${quote}`;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  if (v === null || typeof v !== "object") return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

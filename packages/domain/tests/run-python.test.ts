import { loadPyodide } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";
import { runPythonTests } from "../src/challenge/run-python";
import type { PyodideLike } from "../src/challenge/run-python";
import type { ChallengeTestsInput } from "../src/schemas/challenge";

let py: PyodideLike;
beforeAll(async () => {
  py = (await loadPyodide()) as unknown as PyodideLike;
}, 60000);

const greetTests: ChallengeTestsInput = {
  functionName: "greet",
  signature: { params: [{ name: "name", type: "string" }], returns: "string" },
  cases: [
    { args: ["Ada"], expected: "Hello, Ada!" },
    { args: ["Grace"], expected: "Hello, Grace!" },
  ],
};

describe("runPythonTests", () => {
  it("passes a correct solution and shows values in Python notation", () => {
    const result = runPythonTests(py, 'def greet(name):\n    return f"Hello, {name}!"', greetTests);
    expect(result.passed).toBe(true);
    expect(result.cases[0]).toMatchObject({ args: "'Ada'", expected: "'Hello, Ada!'", actual: "'Hello, Ada!'" });
  });

  it("fails with expected vs actual when the output is wrong", () => {
    const result = runPythonTests(py, 'def greet(name):\n    return "Hi " + name', greetTests);
    expect(result.passed).toBe(false);
    expect(result.cases[0]).toMatchObject({ passed: false, actual: "'Hi Ada'" });
  });

  it("reports a syntax error with its line number on every case", () => {
    const result = runPythonTests(py, "def greet(name)\n    pass", greetTests);
    expect(result.cases.every((c) => c.error === "SyntaxError: expected ':' (line 1)")).toBe(true);
  });

  it("reports a runtime error as the last traceback line, with the player's line", () => {
    const result = runPythonTests(py, 'def greet(name):\n    raise ValueError("nope")', greetTests);
    expect(result.cases.every((c) => c.error === "ValueError: nope (line 2)")).toBe(true);
  });

  it("fails every case when the function is missing", () => {
    const result = runPythonTests(py, "def hello(name):\n    return name", greetTests);
    expect(result.cases.every((c) => c.error === "`greet` is not defined as a function")).toBe(true);
  });

  it("fails the generated starter code (pass returns None)", () => {
    const result = runPythonTests(py, "def greet(name: str) -> str:\n    # your code here\n    pass\n", greetTests);
    expect(result.passed).toBe(false);
    expect(result.cases[0].actual).toBe("None");
  });

  it("treats a returned tuple as a list, and True is not 1", () => {
    const tests: ChallengeTestsInput = {
      functionName: "pair",
      signature: { params: [{ name: "n", type: "int" }], returns: "int[]" },
      cases: [{ args: [1], expected: [1, 2] }],
    };
    expect(runPythonTests(py, "def pair(n):\n    return (n, n + 1)", tests).passed).toBe(true);

    const bools: ChallengeTestsInput = {
      functionName: "is_one",
      signature: { params: [{ name: "n", type: "int" }], returns: "bool" },
      cases: [{ args: [1], expected: true }],
    };
    expect(runPythonTests(py, "def is_one(n):\n    return 1", bools).passed).toBe(false);
  });

  it("compares dictionaries regardless of key order", () => {
    const tests: ChallengeTestsInput = {
      functionName: "count_letters",
      signature: { params: [{ name: "word", type: "string" }], returns: "map<string,int>" },
      cases: [{ args: ["pip"], expected: { p: 2, i: 1 } }],
    };
    expect(runPythonTests(py, 'def count_letters(word):\n    return {"i": 1, "p": 2}', tests).passed).toBe(true);
  });

  it("shows a non-JSON return value with repr and fails it", () => {
    const result = runPythonTests(py, "def greet(name):\n    return {1, 2}", greetTests);
    expect(result.cases[0]).toMatchObject({ passed: false, actual: "{1, 2}" });
  });

  it("gives each run a fresh namespace", () => {
    runPythonTests(py, 'def greet(name):\n    return f"Hello, {name}!"', greetTests);
    const result = runPythonTests(py, "x = 1", greetTests);
    expect(result.cases[0].error).toBe("`greet` is not defined as a function");
  });
});

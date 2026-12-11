import { describe, expect, it } from "vitest";
import { ChallengeTests, matchesType } from "../src/schemas/challenge";

const greet = { params: [{ name: "name", type: "string" }], returns: "string" };

describe("ChallengeTests schema", () => {
  it("accepts a snake_case name, a signature and matching JSON cases", () => {
    const result = ChallengeTests.safeParse({
      functionName: "greet_twice",
      signature: greet,
      cases: [{ args: ["Ada"], expected: "Hello, Ada!" }],
    });
    expect(result.success).toBe(true);
  });

  it("rejects a function name that is not snake_case (it is spliced into code)", () => {
    for (const functionName of ["greet; alert(1)", "Greet", "fullName", "1st"]) {
      expect(ChallengeTests.safeParse({ functionName, signature: greet, cases: [{ args: ["a"], expected: "b" }] }).success).toBe(false);
    }
  });

  it("rejects cases whose arguments or expected value don't match the signature", () => {
    const base = { functionName: "greet", signature: greet };
    expect(ChallengeTests.safeParse({ ...base, cases: [{ args: [1], expected: "x" }] }).success).toBe(false);
    expect(ChallengeTests.safeParse({ ...base, cases: [{ args: ["a", "b"], expected: "x" }] }).success).toBe(false);
    expect(ChallengeTests.safeParse({ ...base, cases: [{ args: ["a"], expected: 3 }] }).success).toBe(false);
  });

  it("rejects zero cases and more than 50", () => {
    const one = { args: ["a"], expected: "b" };
    const base = { functionName: "f", signature: greet };
    expect(ChallengeTests.safeParse({ ...base, cases: [] }).success).toBe(false);
    expect(ChallengeTests.safeParse({ ...base, cases: Array(51).fill(one) }).success).toBe(false);
    expect(ChallengeTests.safeParse({ ...base, cases: Array(50).fill(one) }).success).toBe(true);
  });

  it("requires expected to be present", () => {
    expect(ChallengeTests.safeParse({ functionName: "f", signature: greet, cases: [{ args: ["a"] }] }).success).toBe(false);
  });
});

describe("matchesType", () => {
  it.each([
    [3, "int", true],
    [3.5, "int", false],
    [true, "bool", true],
    [[1, 2], "int[]", true],
    [[1, "2"], "int[]", false],
    [["a"], "string[]", true],
    [{ a: 1 }, "map<string,int>", true],
    [{ a: "1" }, "map<string,int>", false],
    [[1], "map<string,int>", false],
  ] as const)("%j is %s → %s", (value, type, expected) => {
    expect(matchesType(value, type)).toBe(expected);
  });
});

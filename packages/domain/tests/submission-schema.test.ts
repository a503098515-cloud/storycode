import { describe, expect, it } from "vitest";
import { CreateSubmission } from "../src/schemas/submission";

const valid = { stageId: "stage_01", language: "python", codeSubmitted: "def greet(n):\n    return n" };

describe("CreateSubmission Schema", () => {
  it("accepts a valid submission payload", () => {
    expect(CreateSubmission.safeParse({ ...valid, isPassed: true }).success).toBe(true);
  });

  it("rejects an empty stageId or codeSubmitted", () => {
    expect(CreateSubmission.safeParse({ ...valid, stageId: " " }).success).toBe(false);
    expect(CreateSubmission.safeParse({ ...valid, codeSubmitted: "" }).success).toBe(false);
  });

  it("rejects a language that isn't offered", () => {
    expect(CreateSubmission.safeParse({ ...valid, language: "cobol" }).success).toBe(false);
    expect(CreateSubmission.safeParse({ ...valid, language: undefined }).success).toBe(false);
  });

  it("rejects code longer than 10,000 characters", () => {
    expect(CreateSubmission.safeParse({ ...valid, codeSubmitted: "a".repeat(10001) }).success).toBe(false);
  });

  it("defaults isPassed to false if omitted", () => {
    const result = CreateSubmission.safeParse(valid);
    expect(result.success && result.data.isPassed).toBe(false);
  });
});

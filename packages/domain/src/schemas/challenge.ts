// The shape of a stage's unit tests, stored in Stage.challengeTests.
// Tests are JSON data — never code — so the server never evaluates anything.
// One set of cases serves every language; the signature says what types the
// arguments and result are, so starter code can be generated per language.
import { z } from "zod";

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

const JsonValue: z.ZodType<JsonValue> = z.lazy(() =>
  z.union([z.string(), z.number(), z.boolean(), z.null(), z.array(JsonValue), z.record(JsonValue)]),
);

export const VALUE_TYPES = ["int", "bool", "string", "int[]", "string[]", "map<string,int>"] as const;
export const ValueType = z.enum(VALUE_TYPES);
export type ValueType = z.infer<typeof ValueType>;

/** snake_case, so each language can derive its own style from it. */
const SnakeIdentifier = z.string().regex(/^[a-z][a-z0-9_]*$/, "must be a snake_case identifier");

export const Signature = z.object({
  params: z.array(z.object({ name: SnakeIdentifier, type: ValueType })).max(5),
  returns: ValueType,
});
export type SignatureInput = z.infer<typeof Signature>;

export function matchesType(value: unknown, type: ValueType): boolean {
  switch (type) {
    case "int":
      return Number.isInteger(value);
    case "bool":
      return typeof value === "boolean";
    case "string":
      return typeof value === "string";
    case "int[]":
      return Array.isArray(value) && value.every((v) => Number.isInteger(v));
    case "string[]":
      return Array.isArray(value) && value.every((v) => typeof v === "string");
    case "map<string,int>":
      return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value) &&
        Object.values(value).every((v) => Number.isInteger(v))
      );
  }
}

export const ChallengeTests = z
  .object({
    functionName: SnakeIdentifier,
    signature: Signature,
    cases: z
      .array(z.object({ args: z.array(JsonValue), expected: JsonValue }))
      .min(1, "At least one test case is required")
      .max(50, "At most 50 test cases"),
  })
  .superRefine((tests, ctx) => {
    const { params, returns } = tests.signature;
    tests.cases.forEach((testCase, i) => {
      if (testCase.args.length !== params.length) {
        ctx.addIssue({ code: "custom", path: ["cases", i, "args"], message: `needs ${params.length} arguments` });
        return;
      }
      params.forEach((param, j) => {
        if (!matchesType(testCase.args[j], param.type)) {
          ctx.addIssue({ code: "custom", path: ["cases", i, "args", j], message: `${param.name} must be ${param.type}` });
        }
      });
      if (!matchesType(testCase.expected, returns)) {
        ctx.addIssue({ code: "custom", path: ["cases", i, "expected"], message: `expected must be ${returns}` });
      }
    });
  });

export type ChallengeTestsInput = z.infer<typeof ChallengeTests>;

export const StarterCode = z.record(z.string()).nullable();

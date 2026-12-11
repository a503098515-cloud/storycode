// Browser-safe entry point (`@project/domain/challenge`). Imports nothing
// from Prisma, unlike the package root, so client components can use it.
export {
  ChallengeTests,
  Signature,
  StarterCode,
  matchesType,
  type ChallengeTestsInput,
  type SignatureInput,
  type JsonValue,
  type ValueType,
} from "../schemas/challenge";
export { Language, LANGUAGES, LANGUAGE_LABELS, DEFAULT_LANGUAGE } from "../schemas/language";
export { runJavaScriptTests } from "./run-javascript";
export { runPythonTests, gradePythonOutput, pythonRequest, PYTHON_HARNESS, type PyodideLike } from "./run-python";
export { failAll, deepEqual, formatValue, formatArgs, type CaseResult, type RunResult } from "./results";
export { functionNameFor, starterCodeFor, camelCase } from "./signature";

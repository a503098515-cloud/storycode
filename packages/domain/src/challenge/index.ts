// Browser-safe entry point (`@project/domain/challenge`). Imports nothing
// from Prisma, unlike the package root, so client components can use it.
export {
  ChallengeLanguageSchema,
  ChallengeTests,
  type ChallengeLanguage,
  type ChallengeTestsInput,
  type JsonValue,
} from "../schemas/challenge";
export {
  runChallengeTests,
  failAll,
  deepEqual,
  formatArgs,
  formatValue,
  type CaseResult,
  type RunResult,
} from "./run-tests";

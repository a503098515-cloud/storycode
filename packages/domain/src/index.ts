// Web-only domain logic: input validation schemas and database queries.
// The worker does not import from this package.

export {
  Email,
  SignInAttempt,
  SignIn,
  SignUp,
  type SignInInput,
} from "./schemas/user";
export { UpdateProgress, type UpdateProgressInput } from "./schemas/progress";
export { listLevels, getLevel } from "./queries/levels";
export { getProgress, updateProgress } from "./queries/progress";
export * from "./queries/levels";
export {
  getUser,
  getUserProfile,
  getUserByUsername,
  createCredentialUser,
  findOrCreateUser,
  findOrCreateOAuthUser,
} from "./queries/users";
export { LevelIdParam } from "./schemas/level";
export * from "./schemas/submission";
export * from "./queries/submission"
export { ChallengeTests, type ChallengeTestsInput } from "./schemas/challenge";
export { Language, SetLanguage, LANGUAGES, DEFAULT_LANGUAGE, type SetLanguageInput } from "./schemas/language";
export { listLevelsWithStages, stageStatuses, type StageStatus } from "./queries/stages";
export { setLanguage } from "./queries/language";

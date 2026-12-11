// Validation for submissions. Runs at the API boundary before any database
// operation — invalid shapes never reach the database.
import { z } from "zod";
import { Language } from "./language";

export const CreateSubmission = z.object({
  stageId: z.string().trim().min(1, "Stage ID is required"),
  language: Language,
  codeSubmitted: z.string().min(1, "Submitted code cannot be empty").max(10000, "Code is too long"),
  isPassed: z.boolean().optional().default(false),
});

export type CreateSubmissionInput = z.infer<typeof CreateSubmission>;

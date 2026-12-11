// Database queries for submissions. Every query is scoped by userId.
// A passing submission and the progress it earns are written in one
// transaction (docs/specs/levels/stages.md).
import { prisma } from "@project/db";
import type { CreateSubmissionInput } from "../schemas/submission";
import { stageStatuses } from "./stages";

export function listSubmissions(userId: string) {
  return prisma.submission.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export function getSubmissionById(userId: string, submissionId: string) {
  return prisma.submission.findFirst({
    where: { id: submissionId, userId },
  });
}

export class SubmissionError extends Error {
  constructor(readonly code: "STAGE_NOT_FOUND" | "STAGE_LOCKED", message: string) {
    super(message);
  }
}

export interface NextStage {
  id: string;
  levelOrder: number;
  stageOrder: number;
  title: string;
}

export interface SubmissionProgress {
  /** True when this submission completed the stage for the first time. */
  stageCompleted: boolean;
  /** True when that completion finished the stage's whole level. */
  levelCompleted: boolean;
  /** The player's new current stage, or null when every stage is done. */
  next: NextStage | null;
}

export async function createSubmission(userId: string, input: CreateSubmissionInput) {
  return prisma.$transaction(async (tx) => {
    const stage = await tx.stage.findUnique({ where: { id: input.stageId } });
    if (!stage) throw new SubmissionError("STAGE_NOT_FOUND", "Stage not found");

    const [ordered, completions] = await Promise.all([
      tx.stage.findMany({
        orderBy: [{ level: { order: "asc" } }, { order: "asc" }],
        select: { id: true, order: true, title: true, levelId: true, level: { select: { order: true } } },
      }),
      tx.stageCompletion.findMany({ where: { userId }, select: { stageId: true } }),
    ]);
    const completed = new Set(completions.map((c) => c.stageId));
    const status = stageStatuses(ordered, completed).get(stage.id);
    if (status === "locked") throw new SubmissionError("STAGE_LOCKED", "Finish the earlier stages first");

    const submission = await tx.submission.create({
      data: {
        userId,
        levelId: stage.levelId,
        stageId: stage.id,
        language: input.language,
        codeSubmitted: input.codeSubmitted,
        isPassed: input.isPassed,
      },
    });

    const progress: SubmissionProgress = { stageCompleted: false, levelCompleted: false, next: null };
    if (!input.isPassed || status === "completed") {
      return { submission, progress };
    }

    // skipDuplicates: two tabs passing at once still leave one row.
    await tx.stageCompletion.createMany({ data: [{ userId, stageId: stage.id }], skipDuplicates: true });
    completed.add(stage.id);

    const statuses = stageStatuses(ordered, completed);
    const nextStage = ordered.find((s) => statuses.get(s.id) === "current") ?? null;
    progress.stageCompleted = true;
    progress.levelCompleted = ordered.filter((s) => s.levelId === stage.levelId).every((s) => completed.has(s.id));
    progress.next = nextStage && {
      id: nextStage.id,
      levelOrder: nextStage.level.order,
      stageOrder: nextStage.order,
      title: nextStage.title,
    };

    await tx.user.update({
      where: { id: userId },
      data: { currentLevelId: nextStage?.levelId ?? stage.levelId },
    });

    return { submission, progress };
  });
}

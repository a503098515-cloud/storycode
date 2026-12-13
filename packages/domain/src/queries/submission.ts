// Database queries for todos. Every query is scoped by userId — no exceptions.
// A todo and its event are written in a single transaction, always.
// Database queries for todos. Every query is scoped by userId — no exceptions.
import { prisma } from "@project/db";
import type { CreateSubmissionInput } from "../schemas/submission";
import { getLevelStatuses } from "./levels";

// get all lists
export function listSubmissions(userId: string) {
  return prisma.submission.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

// Get ID
export function getSubmissionById(userId: string, submissionId: string) {
  return prisma.submission.findFirst({
    where: {
      id: submissionId,
      userId,
    },
  });
}

// Save a new submission 
export async function createSubmission(userId: string, input: CreateSubmissionInput) {
  return prisma.$transaction(async (tx) => {
    await tx.user.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
        email: `${userId}@example.com`,
        username: userId,
        name: "Test User",
      },
    });
    const [levels, passedSubmissions] = await Promise.all([
      tx.level.findMany({ orderBy: { order: "asc" }, select: { id: true, order: true } }),
      tx.submission.findMany({
        where: { userId, isPassed: true },
        select: { levelId: true },
      }),
    ]);
    const targetLevel = levels.find(({ id }) => id === input.levelId);
    const completedLevelIds = passedSubmissions.map(({ levelId }) => levelId);
    const status = getLevelStatuses(levels, completedLevelIds).get(input.levelId);
    if (!targetLevel || !status) {
      const error = new Error("Level not found");
      Object.assign(error, { code: "LEVEL_NOT_FOUND" });
      throw error;
    }
    if (status === "locked") {
      const error = new Error("Level not found");
      Object.assign(error, { code: "LEVEL_LOCKED" });
      throw error;
    }

    const submission = await tx.submission.create({
      data: {
        userId,
        ...input,
      },
    });

    if (input.isPassed && status === "current") {
      const completedAfterSubmission = new Set([...completedLevelIds, input.levelId]);
      const nextLevel = levels.find(({ id }) => !completedAfterSubmission.has(id));
      await tx.user.update({
        where: { id: userId },
        data: { currentLevelId: nextLevel?.id ?? null },
      });
    }

    return submission;
  });
}
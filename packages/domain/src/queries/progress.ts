import { prisma } from "@project/db";
import type { UpdateProgressInput } from "../schemas/progress";
import { getLevelForUser } from "./levels";

export function getProgress(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { currentLevelId: true },
  });
}


export async function updateProgress(userId: string, input: UpdateProgressInput) {
  const level = await getLevelForUser(userId, input.currentLevelId);
  if (!level) {
    const error = new Error("Level not found");
    Object.assign(error, { code: "LEVEL_NOT_FOUND" });
    throw error;
  }

  return prisma.user.update({
    where: { id: userId },
    data: { currentLevelId: input.currentLevelId },
    select: { currentLevelId: true },
  });
}
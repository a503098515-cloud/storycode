// Levels with their stages, and each stage's status for one player.
// The unlock rule lives here and nowhere else: the first stage (in level,
// then stage order) that the player has not completed is "current", every
// later uncompleted stage is "locked". See docs/specs/levels/stages.md.
import { prisma } from "@project/db";

export type StageStatus = "completed" | "current" | "locked";

type Ordered = { id: string };

/** Status for each stage id, given stages in play order and the completed ids. */
export function stageStatuses(stagesInOrder: Ordered[], completed: Set<string>): Map<string, StageStatus> {
  const statuses = new Map<string, StageStatus>();
  let currentFound = false;
  for (const stage of stagesInOrder) {
    if (completed.has(stage.id)) statuses.set(stage.id, "completed");
    else if (!currentFound) {
      statuses.set(stage.id, "current");
      currentFound = true;
    } else statuses.set(stage.id, "locked");
  }
  return statuses;
}

const levelsWithStages = {
  orderBy: { order: "asc" as const },
  include: { stages: { orderBy: { order: "asc" as const } } },
};

export async function listLevelsWithStages(userId: string) {
  const [levels, completions] = await Promise.all([
    prisma.level.findMany(levelsWithStages),
    prisma.stageCompletion.findMany({ where: { userId }, select: { stageId: true } }),
  ]);
  const statuses = stageStatuses(
    levels.flatMap((l) => l.stages),
    new Set(completions.map((c) => c.stageId)),
  );
  return levels.map((level) => ({
    ...level,
    stages: level.stages.map((stage) => ({ ...stage, status: statuses.get(stage.id) ?? "locked" })),
  }));
}

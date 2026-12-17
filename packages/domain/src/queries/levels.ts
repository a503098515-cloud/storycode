import { prisma } from "@project/db";

export type LevelStatus = "completed" | "current" | "locked";

type OrderedLevel = { id: string };

export function getLevelStatuses(
  levels: OrderedLevel[],
  completedLevelIds: Iterable<string>,
): Map<string, LevelStatus> {
  const completed = new Set(completedLevelIds);
  const currentId = levels.find(({ id }) => !completed.has(id))?.id;

  return new Map(
    levels.map(({ id }) => [
      id,
      completed.has(id) ? "completed" : id === currentId ? "current" : "locked",
    ]),
  );
}

export function listLevels() {
  return prisma.level.findMany({ orderBy: { order: "asc" } });
}

export async function listLevelsForUser(userId: string) {
  const [levels, passedSubmissions, user] = await Promise.all([
    prisma.level.findMany({ orderBy: { order: "asc" } }),
    prisma.submission.findMany({
      where: { userId, isPassed: true },
      select: { levelId: true },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { currentLevelId: true },
    }),
  ]);
  const statuses = getLevelStatuses(
    levels,
    passedSubmissions.map(({ levelId }) => levelId),
  );
  const savedStatus = user?.currentLevelId
    ? statuses.get(user.currentLevelId)
    : undefined;
  const currentLevelId =
    user?.currentLevelId && savedStatus !== undefined && savedStatus !== "locked"
      ? user.currentLevelId
      : levels.find(({ id }) => statuses.get(id) === "current")?.id ?? null;

  return {
    currentLevelId,
    levels: levels.map((level) => ({
      ...level,
      status: statuses.get(level.id) ?? "locked",
    })),
  };
}

export async function getLevelForUser(userId: string, levelId: string) {
  const { levels } = await listLevelsForUser(userId);
  return levels.find(({ id, status }) => id === levelId && status !== "locked") ?? null;
}

export function getLevel(id: string) {
  return prisma.level.findUnique({ where: { id } });
}
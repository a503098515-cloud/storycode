// Stages, the unlock rule and automatic progress, against a real (PGlite)
// database. Behavior: docs/specs/levels/stages.md
import { beforeAll, describe, expect, it } from "vitest";

type Domain = typeof import("@project/domain");
let domain: Domain;
let db: typeof import("@project/db");

const tests = {
  functionName: "add",
  signature: { params: [{ name: "a", type: "int" }, { name: "b", type: "int" }], returns: "int" },
  cases: [{ args: [1, 2], expected: 3 }],
};

// Two levels × three stages, with level orders unique to this file.
let stageIds: string[][] = [];
let levelIds: string[] = [];

beforeAll(async () => {
  process.env.PGLITE_DATA_DIR = "memory://";
  delete process.env.DATABASE_URL;
  domain = await import("@project/domain");
  db = await import("@project/db");

  for (const order of [301, 302]) {
    const level = await db.prisma.level.create({
      data: { title: `L${order}`, storyText: "Chapter.", concept: "Testing", order },
    });
    levelIds.push(level.id);
    const ids: string[] = [];
    for (const stageOrder of [1, 2, 3]) {
      const stage = await db.prisma.stage.create({
        data: {
          levelId: level.id,
          order: stageOrder,
          title: `S${stageOrder}`,
          storyText: "Intro.",
          outroText: "Ending.",
          codingChallenge: "Write add(a, b).",
          challengeTests: tests,
        },
      });
      ids.push(stage.id);
    }
    stageIds.push(ids);
  }
}, 30000);

async function newPlayer(name: string) {
  return db.prisma.user.create({ data: { name, username: name } });
}

function statusesFor(levels: Awaited<ReturnType<Domain["listLevelsWithStages"]>>) {
  return levels.filter((l) => levelIds.includes(l.id)).map((l) => l.stages.map((s) => s.status));
}

const passing = (stageId: string) => ({ stageId, language: "python" as const, codeSubmitted: "x", isPassed: true });

describe("stages and saved progress", () => {
  it("opens only the first stage for a new player, ordered by level then stage", async () => {
    const player = await newPlayer("stages-new");
    const levels = await domain.listLevelsWithStages(player.id);
    expect(statusesFor(levels)).toEqual([
      ["current", "locked", "locked"],
      ["locked", "locked", "locked"],
    ]);
  });

  it("saves progress automatically on a passing submission", async () => {
    const player = await newPlayer("stages-pass");
    const { submission, progress } = await domain.createSubmission(player.id, passing(stageIds[0][0]));

    expect(submission).toMatchObject({ stageId: stageIds[0][0], levelId: levelIds[0], language: "python", isPassed: true });
    expect(progress).toEqual({
      stageCompleted: true,
      levelCompleted: false,
      next: { id: stageIds[0][1], levelOrder: 301, stageOrder: 2, title: "S2" },
    });
    expect(statusesFor(await domain.listLevelsWithStages(player.id))[0]).toEqual(["completed", "current", "locked"]);
  });

  it("unlocks the next level after stage 3 and moves currentLevelId", async () => {
    const player = await newPlayer("stages-level");
    for (const id of stageIds[0].slice(0, 2)) await domain.createSubmission(player.id, passing(id));
    const { progress } = await domain.createSubmission(player.id, passing(stageIds[0][2]));

    expect(progress.levelCompleted).toBe(true);
    expect(progress.next).toMatchObject({ id: stageIds[1][0], levelOrder: 302, stageOrder: 1 });
    expect((await domain.getUser(player.id))?.currentLevelId).toBe(levelIds[1]);
  });

  it("stores a failing submission without changing progress", async () => {
    const player = await newPlayer("stages-fail");
    const { progress } = await domain.createSubmission(player.id, { ...passing(stageIds[0][0]), isPassed: false });
    expect(progress).toEqual({ stageCompleted: false, levelCompleted: false, next: null });
    expect(statusesFor(await domain.listLevelsWithStages(player.id))[0][0]).toBe("current");
  });

  it("lets a player practise a completed stage without a second completion", async () => {
    const player = await newPlayer("stages-again");
    await domain.createSubmission(player.id, passing(stageIds[0][0]));
    const again = await domain.createSubmission(player.id, { ...passing(stageIds[0][0]), language: "javascript" });

    expect(again.submission.language).toBe("javascript");
    expect(again.progress.stageCompleted).toBe(false);
    expect(await db.prisma.stageCompletion.count({ where: { userId: player.id } })).toBe(1);
  });

  it("keeps one completion when two passes race", async () => {
    const player = await newPlayer("stages-race");
    await Promise.all([
      domain.createSubmission(player.id, passing(stageIds[0][0])),
      domain.createSubmission(player.id, passing(stageIds[0][0])),
    ]);
    expect(await db.prisma.stageCompletion.count({ where: { userId: player.id } })).toBe(1);
  });

  it("refuses a locked stage and writes nothing", async () => {
    const player = await newPlayer("stages-locked");
    await expect(domain.createSubmission(player.id, passing(stageIds[1][0]))).rejects.toMatchObject({
      code: "STAGE_LOCKED",
    });
    expect(await db.prisma.submission.count({ where: { userId: player.id } })).toBe(0);
  });

  it("refuses an unknown stage", async () => {
    const player = await newPlayer("stages-unknown");
    await expect(domain.createSubmission(player.id, passing("nope"))).rejects.toMatchObject({ code: "STAGE_NOT_FOUND" });
  });

  it("keeps each player's progress to themselves", async () => {
    const a = await newPlayer("stages-owner");
    const b = await newPlayer("stages-stranger");
    await domain.createSubmission(a.id, passing(stageIds[0][0]));
    expect(statusesFor(await domain.listLevelsWithStages(b.id))[0][0]).toBe("current");
  });

  it("saves the player's language, defaulting to Python", async () => {
    const player = await newPlayer("stages-language");
    expect((await domain.getUser(player.id))?.language).toBe("python");
    await domain.setLanguage(player.id, "javascript");
    expect((await domain.getUser(player.id))?.language).toBe("javascript");
  });
});

import { describe, it, expect, beforeAll } from "vitest";

type Domain = typeof import("@project/domain");
let domain: Domain;
let db: typeof import("@project/db");

beforeAll(async () => {
  process.env.PGLITE_DATA_DIR = "memory://";
  delete process.env.DATABASE_URL;
  domain = await import("@project/domain");
  db = await import("@project/db");
}, 30000);

describe("level and submission domain (PGlite door)", () => {
  it("find-or-create is idempotent per email", async () => {
    const a = await domain.findOrCreateUser("ada-it@example.com");
    const b = await domain.findOrCreateUser("ada-it@example.com");
    expect(b.id).toBe(a.id);
  });

  it("keeps submissions scoped to their user", async () => {
    const owner = await domain.findOrCreateUser("owner-it@example.com");
    const stranger = await domain.findOrCreateUser("stranger-it@example.com");
    const level = await db.prisma.level.create({
      data: { title: "Intro", storyText: "Begin.", concept: "Basics", order: 1 },
    });
    const stage = await db.prisma.stage.create({
      data: {
        levelId: level.id,
        order: 1,
        title: "First",
        storyText: "Begin.",
        outroText: "Done.",
        codingChallenge: "Write greet(name).",
        challengeTests: {
          functionName: "greet",
          signature: { params: [{ name: "name", type: "string" }], returns: "string" },
          cases: [{ args: ["Ada"], expected: "Hello, Ada!" }],
        },
      },
    });
    const { submission } = await domain.createSubmission(owner.id, {
      stageId: stage.id,
      language: "python",
      codeSubmitted: "print(1)",
      isPassed: false,
    });
    expect(submission.userId).toBe(owner.id);
    expect(await domain.listSubmissions(stranger.id)).toHaveLength(0);
  });

  it("returns a level's stages with their tests", async () => {
    const levels = await domain.listLevelsWithStages((await domain.findOrCreateUser("reader-it@example.com")).id);
    const intro = levels.find((l) => l.title === "Intro");
    expect(intro?.stages).toHaveLength(1);
    expect(domain.ChallengeTests.parse(intro?.stages[0].challengeTests).functionName).toBe("greet");
  });
});

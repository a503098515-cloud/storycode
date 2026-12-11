-- Levels become chapters of three stages; progress is saved per stage.
-- See docs/specs/levels/stages.md. The seed fills in the stages
-- (docs/runbooks/release-level-content.md): run migrate, then seed.

ALTER TABLE "Level" RENAME COLUMN "codingChallenge" TO "concept";
ALTER TABLE "Level" DROP COLUMN "starterCode";
ALTER TABLE "Level" DROP COLUMN "challengeTests";

CREATE TABLE "Stage" (
  "id" TEXT NOT NULL,
  "levelId" TEXT NOT NULL,
  "order" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "storyText" TEXT NOT NULL,
  "outroText" TEXT NOT NULL,
  "codingChallenge" TEXT NOT NULL,
  "starterCode" JSONB,
  "challengeTests" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Stage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Stage_levelId_order_key" ON "Stage"("levelId", "order");

ALTER TABLE "Stage"
  ADD CONSTRAINT "Stage_levelId_fkey"
  FOREIGN KEY ("levelId") REFERENCES "Level"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "StageCompletion" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "stageId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StageCompletion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "StageCompletion_userId_stageId_key" ON "StageCompletion"("userId", "stageId");

ALTER TABLE "StageCompletion"
  ADD CONSTRAINT "StageCompletion_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "StageCompletion"
  ADD CONSTRAINT "StageCompletion_stageId_fkey"
  FOREIGN KEY ("stageId") REFERENCES "Stage"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Submission"
  ADD COLUMN "stageId" TEXT,
  ADD COLUMN "language" TEXT NOT NULL DEFAULT 'javascript';

CREATE INDEX "Submission_stageId_idx" ON "Submission"("stageId");

ALTER TABLE "Submission"
  ADD CONSTRAINT "Submission_stageId_fkey"
  FOREIGN KEY ("stageId") REFERENCES "Stage"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "User" ADD COLUMN "language" TEXT NOT NULL DEFAULT 'python';

ALTER TABLE "Level"
  ADD COLUMN "difficulty" TEXT NOT NULL DEFAULT 'easy';

UPDATE "Level"
SET "difficulty" = CASE
  WHEN "order" BETWEEN 9 AND 16 THEN 'medium'
  WHEN "order" >= 17 THEN 'hard'
  ELSE 'easy'
END;

ALTER TABLE "Level"
  ADD CONSTRAINT "Level_difficulty_check"
  CHECK ("difficulty" IN ('easy', 'medium', 'hard'));

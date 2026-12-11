// Seeds the story: levels and their stages. Safe to re-run — levels are
// matched by `order` and stages by (level, order), and existing rows are
// updated in place, so player progress (StageCompletion) is kept.
// Run via: pnpm db:seed  (production: docs/runbooks/release-level-content.md)

import { prisma } from "@project/db";
import { STORY } from "./story";

async function main() {
  let stageCount = 0;
  for (const { stages, ...level } of STORY) {
    const saved = await prisma.level.upsert({ where: { order: level.order }, update: level, create: level });
    for (const [index, stage] of stages.entries()) {
      const order = index + 1;
      const data = { ...stage, order, levelId: saved.id };
      await prisma.stage.upsert({
        where: { levelId_order: { levelId: saved.id, order } },
        update: data,
        create: data,
      });
      stageCount++;
    }
  }
  console.log(`seed: ensured ${STORY.length} levels and ${stageCount} stages`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

// Seeds the demo course. Run via: pnpm db:seed

import { prisma } from "@project/db";

const LEVELS = [
  {
    title: "The First Function",
    storyText:
      "You wake at the gate of a walled city. The guard won't let anyone in who can't greet the townsfolk properly — and the townsfolk only answer to their own names.",
    codingChallenge:
      'Write a function greet(name) that returns a greeting for that name. greet("Ada") should return "Hello, Ada!"',
    starterCode: "function greet(name) {\n  // your code here\n}\n",
    challengeTests: {
      functionName: "greet",
      cases: [
        { args: ["Ada"], expected: "Hello, Ada!" },
        { args: ["Grace"], expected: "Hello, Grace!" },
        { args: ["World"], expected: "Hello, World!" },
      ],
    },
    difficulty: "easy",
    order: 1,
  },
  {
    title: "The Coin Counter",
    storyText:
      "A shopkeeper needs help counting coins from two small purses before the travelers continue their journey.",
    codingChallenge:
      "Write a function add(a, b) that returns the sum of two numbers.",
    starterCode: "function add(a, b) {\n  // your code here\n}\n",
    challengeTests: {
      functionName: "add",
      cases: [
        { args: [2, 3], expected: 5 },
        { args: [-2, 5], expected: 3 },
        { args: [0, 0], expected: 0 },
      ],
    },
    difficulty: "easy",
    order: 2,
  },
  {
    title: "Even Steps",
    storyText:
      "A quiet bridge marks safe stones with even numbers. Help the travelers decide which stones are safe.",
    codingChallenge:
      "Write a function isEven(number) that returns true when number is even and false otherwise.",
    starterCode: "function isEven(number) {\n  // your code here\n}\n",
    challengeTests: {
      functionName: "isEven",
      cases: [
        { args: [0], expected: true },
        { args: [2], expected: true },
        { args: [3], expected: false },
        { args: [-4], expected: true },
      ],
    },
    difficulty: "medium",
    order: 3,
  },
  {
    title: "The Collector's Satchel",
    storyText:
      "A traveling collector has a satchel full of duplicate charms. Sort out the unique charms while keeping the order in which they first appeared.",
    codingChallenge:
      "Write a function uniqueValues(items) that returns a new array containing each value only once, in its original order.",
    starterCode: "function uniqueValues(items) {\n  // your code here\n}\n",
    challengeTests: {
      functionName: "uniqueValues",
      cases: [
        { args: [[]], expected: [] },
        { args: [[1, 1, 2]], expected: [1, 2] },
        { args: [["gem", "coin", "gem", "map"]], expected: ["gem", "coin", "map"] },
      ],
    },
    difficulty: "medium",
    order: 4,
  },
  {
    title: "The Merchant's Ledger",
    storyText:
      "The merchants need a clear ledger before the market closes. Add each sale to the total for its category.",
    codingChallenge:
      "Write a function totalByCategory(sales) that returns an object whose keys are categories and whose values are the sum of their sale amounts. Return an empty object when there are no sales.",
    starterCode: "function totalByCategory(sales) {\n  // your code here\n}\n",
    challengeTests: {
      functionName: "totalByCategory",
      cases: [
        { args: [[]], expected: {} },
        {
          args: [[{ category: "fruit", amount: 4 }]],
          expected: { fruit: 4 },
        },
        {
          args: [
            [
              { category: "fruit", amount: 4 },
              { category: "tea", amount: 3 },
              { category: "fruit", amount: 2 },
            ],
          ],
          expected: { fruit: 6, tea: 3 },
        },
      ],
    },
    difficulty: "hard",
    order: 5,
  },
  {
    title: "The Guardian's Seal",
    storyText:
      "The final gate opens only for a balanced seal. Check that every opening bracket has a matching closer in the correct order.",
    codingChallenge:
      "Write a function hasBalancedBrackets(text) that returns true when (), [], and {} are correctly balanced. Ignore all other characters.",
    starterCode: "function hasBalancedBrackets(text) {\n  // your code here\n}\n",
    challengeTests: {
      functionName: "hasBalancedBrackets",
      cases: [
        { args: [""], expected: true },
        { args: ["()"], expected: true },
        { args: ["{[()]}"], expected: true },
        { args: ["(]"], expected: false },
        { args: ["([)]"], expected: false },
        { args: ["(()"], expected: false },
      ],
    },
    difficulty: "hard",
    order: 6,
  },
];

async function main() {
  const replacementTitles = new Map(
    LEVELS.filter((level) => level.order >= 4).map(({ order, title }) => [order, title]),
  );

  await prisma.$transaction(async (tx) => {
    const existingLevels = await tx.level.findMany({
      where: { order: { gte: 4 } },
      select: { id: true, order: true, title: true },
    });
    const hasLegacyLevels = existingLevels.some(
      (level) => level.order > 6 || replacementTitles.get(level.order) !== level.title,
    );

    if (hasLegacyLevels) {
      const oldLevelIds = existingLevels.map(({ id }) => id);
      await tx.user.updateMany({
        where: { currentLevelId: { in: oldLevelIds } },
        data: { currentLevelId: null },
      });
      await tx.submission.deleteMany({
        where: { levelId: { in: oldLevelIds } },
      });
      await tx.level.deleteMany({
        where: { id: { in: oldLevelIds } },
      });
    }

    for (const level of LEVELS) {
      await tx.level.upsert({
        where: { order: level.order },
        update: level,
        create: level,
      });
    }

    const levelCount = await tx.level.count();
    if (levelCount !== LEVELS.length) {
      throw new Error(`Expected ${LEVELS.length} demo levels, found ${levelCount}`);
    }
  });

  console.log(`seed: ensured ${LEVELS.length} levels`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

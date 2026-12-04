// Seeds starter levels. Safe to re-run through unique keys.
// Run via: pnpm db:seed

import { prisma } from "@project/db";

// challengeTests must match ChallengeTests (packages/domain) — see
// docs/specs/levels/coding-challenge.md. Omitted = no tests for that level.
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
    order: 3,
  },
];

async function main() {
  for (const level of LEVELS) {
    await prisma.level.upsert({ where: { order: level.order }, update: level, create: level });
  }
  console.log(`seed: ensured ${LEVELS.length} levels`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

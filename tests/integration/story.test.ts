// Checks the seeded story itself: every level has three stages, every
// stage's tests match the ChallengeTests shape, and a reference solution
// passes every stage in both Python and JavaScript — so no stage is
// impossible, and the tests aren't trivially passable by the starter code.
import { loadPyodide } from "pyodide";
import { beforeAll, describe, expect, it } from "vitest";
import {
  ChallengeTests,
  runJavaScriptTests,
  runPythonTests,
  starterCodeFor,
  type PyodideLike,
} from "../../packages/domain/src/challenge/index";
import { STORY } from "../../apps/migrate/src/story";

const PYTHON: Record<string, string> = {
  greet: 'def greet(name):\n    return f"Hello, {name}!"',
  shout: 'def shout(word):\n    return word.upper() + "!"',
  full_name: 'def full_name(first, last):\n    return first + " " + last',
  add: "def add(a, b):\n    return a + b",
  total_coins: "def total_coins(gold, silver):\n    return gold * 10 + silver",
  share: "def share(coins, people):\n    return coins // people",
  is_even: "def is_even(n):\n    return n % 2 == 0",
  is_safe: "def is_safe(n):\n    return n % 2 == 0 and n > 0",
  bigger: "def bigger(a, b):\n    return a if a > b else b",
  count_up: "def count_up(n):\n    return list(range(1, n + 1))",
  sum_to: "def sum_to(n):\n    total = 0\n    for i in range(1, n + 1):\n        total += i\n    return total",
  countdown: "def countdown(n):\n    return list(range(n, 0, -1))",
  count_vowels: 'def count_vowels(text):\n    return sum(1 for c in text.lower() if c in "aeiou")',
  reverse_word: "def reverse_word(word):\n    return word[::-1]",
  is_palindrome: "def is_palindrome(word):\n    w = word.lower()\n    return w == w[::-1]",
  total_price: "def total_price(prices):\n    return sum(prices)",
  cheapest: "def cheapest(prices):\n    return min(prices)",
  in_stock: "def in_stock(items, item):\n    return item in items",
  distance: "def distance(places, place):\n    return places.get(place, -1)",
  count_letters:
    "def count_letters(word):\n    counts = {}\n    for c in word:\n        counts[c] = counts.get(c, 0) + 1\n    return counts",
  closest: 'def closest(routes):\n    return min(routes, key=routes.get) if routes else ""',
  vault_digits: 'def vault_digits(code):\n    return [int(d) for d in code.split("-")] if code else []',
  checksum: "def checksum(digits):\n    return sum(d * (i + 1) for i, d in enumerate(digits))",
  break_loop:
    "def break_loop(steps, limit):\n    if sum(steps) == 0:\n        return -1\n    total = 0\n    count = 0\n    while True:\n        for s in steps:\n            total += s\n            count += 1\n            if total > limit:\n                return count",
};

const JAVASCRIPT: Record<string, string> = {
  greet: "const greet = (name) => `Hello, ${name}!`;",
  shout: 'const shout = (word) => word.toUpperCase() + "!";',
  full_name: 'const fullName = (first, last) => first + " " + last;',
  add: "const add = (a, b) => a + b;",
  total_coins: "const totalCoins = (gold, silver) => gold * 10 + silver;",
  share: "const share = (coins, people) => Math.floor(coins / people);",
  is_even: "const isEven = (n) => n % 2 === 0;",
  is_safe: "const isSafe = (n) => n % 2 === 0 && n > 0;",
  bigger: "const bigger = (a, b) => Math.max(a, b);",
  count_up: "const countUp = (n) => Array.from({ length: n }, (_, i) => i + 1);",
  sum_to: "function sumTo(n) { let t = 0; for (let i = 1; i <= n; i++) t += i; return t; }",
  countdown: "const countdown = (n) => Array.from({ length: n }, (_, i) => n - i);",
  count_vowels: "const countVowels = (text) => [...text.toLowerCase()].filter((c) => 'aeiou'.includes(c)).length;",
  reverse_word: 'const reverseWord = (word) => [...word].reverse().join("");',
  is_palindrome: "const isPalindrome = (w) => w.toLowerCase() === [...w.toLowerCase()].reverse().join('');",
  total_price: "const totalPrice = (prices) => prices.reduce((a, b) => a + b, 0);",
  cheapest: "const cheapest = (prices) => Math.min(...prices);",
  in_stock: "const inStock = (items, item) => items.includes(item);",
  distance: "const distance = (places, place) => (place in places ? places[place] : -1);",
  count_letters: "function countLetters(word) { const c = {}; for (const ch of word) c[ch] = (c[ch] ?? 0) + 1; return c; }",
  closest:
    'const closest = (routes) => Object.keys(routes).reduce((best, k) => (best === "" || routes[k] < routes[best] ? k : best), "");',
  vault_digits: 'const vaultDigits = (code) => (code ? code.split("-").map(Number) : []);',
  checksum: "const checksum = (digits) => digits.reduce((t, d, i) => t + d * (i + 1), 0);",
  break_loop:
    "function breakLoop(steps, limit) { if (steps.reduce((a, b) => a + b, 0) === 0) return -1; let t = 0, n = 0; for (;;) for (const s of steps) { t += s; n++; if (t > limit) return n; } }",
};

let py: PyodideLike;
beforeAll(async () => {
  py = (await loadPyodide()) as unknown as PyodideLike;
}, 60000);

describe("the seeded story", () => {
  it("has 8 levels, each with exactly three stages, in order", () => {
    expect(STORY.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const level of STORY) expect(level.stages).toHaveLength(3);
  });

  it("gives every stage a story intro, a story ending and a challenge", () => {
    for (const stage of STORY.flatMap((l) => l.stages)) {
      expect(stage.title.trim()).not.toBe("");
      expect(stage.storyText.trim()).not.toBe("");
      expect(stage.outroText.trim()).not.toBe("");
      expect(stage.codingChallenge).toContain(stage.challengeTests.functionName);
    }
  });

  for (const level of STORY) {
    for (const stage of level.stages) {
      const name = stage.challengeTests.functionName;
      describe(`Level ${level.order}: ${stage.title} (${name})`, () => {
        const tests = ChallengeTests.parse(stage.challengeTests);

        it("passes the reference solution in Python and JavaScript", () => {
          expect(runPythonTests(py, PYTHON[name], tests).cases.filter((c) => !c.passed)).toEqual([]);
          expect(runJavaScriptTests(JAVASCRIPT[name], tests).cases.filter((c) => !c.passed)).toEqual([]);
        });

        it("fails the generated starter code in both languages", () => {
          expect(runPythonTests(py, starterCodeFor("python", name, tests.signature), tests).passed).toBe(false);
          expect(runJavaScriptTests(starterCodeFor("javascript", name, tests.signature), tests).passed).toBe(false);
        });
      });
    }
  }
});

---
type: feature
---

# A level with challenge tests grades the player's code in the browser

## Why

A player learns more when the game tells them whether their code works, not
only that it was saved. The first level gives a small function to write in a
real code editor, and unit tests show which inputs give the expected output.

## Where it lives

- `packages/db/prisma/migrations/0002_level_challenge.sql` — the
  `Level.starterCode` and `Level.challengeTests` columns
- `packages/db/prisma/migrations/0004_level_difficulty.sql` and
  `packages/db/prisma/schema.prisma` — stored difficulty for each level
- `packages/domain/src/schemas/challenge.ts` — `ChallengeTests`, the Zod
  shape of a level's tests
- `packages/domain/src/challenge/run-tests.ts` — `runChallengeTests`, the
  pure grader
- `packages/domain/src/challenge/index.ts` — the `@project/domain/challenge`
  entry point, safe to import in the browser
- `apps/web/public/challenge.worker.mjs` — standalone module Web Worker that
  initializes and runs the selected language
- `apps/web/scripts/prepare-python-runtime.mjs` — copies the locked Pyodide
  runtime into the web app's public assets
- `apps/web/lib/run-in-worker.ts` — starts the worker and enforces the time limit
- `apps/web/components/CodeEditor.tsx` — the CodeMirror editor
- `apps/web/components/SubmissionForm.tsx` — editor, Run tests, submit
- `apps/web/components/TestResults.tsx` — the live-region summary and per-case results
- `apps/web/app/api/ai/assist/route.ts` — optional AI assistance through the Classroom API
- `apps/migrate/src/seed.ts` — seeded levels' stories, starter code, and tests

## Behavior

- The seed includes a second easy level, "The Coin Counter", which asks
  players to add two numbers and provides automated test cases.
- The seed includes a third medium level, "Even Steps", which asks players
  to determine whether an integer is even and provides automated test cases.
- The seed includes three demo levels at orders 4–6: "The Collector's
  Satchel", "The Merchant's Ledger", and "The Guardian's Seal". Each includes
  starter code and automated JSON test cases.
- The six-level demo has two levels per difficulty: Easy levels 1–2, Medium
  levels 3–4, and Hard levels 5–6. The original first three titles and
  challenge prompts remain unchanged.

- A level's `challengeTests` is either `null` or
  `{ functionName, cases: [{ args, expected }] }`, with 1–50 cases.
  `functionName` is a JavaScript identifier. `GET /api/levels` returns
  `starterCode` and `challengeTests` with the rest of the row.
- Every level's solution box is a CodeMirror editor with a JavaScript/Python
  language selector and matching syntax highlighting. JavaScript starts with
  the level's `starterCode`; Python starts with the same function signature
  translated to `def` syntax. Each language keeps its own code while the
  player switches, and the language preference is remembered in this browser.
  Tab moves focus out of the editor, so it is not a keyboard trap.
- Each level appears on its own page. After every challenge test passes, a
  next-level arrow appears; editing the code clears the pass result and hides
  the arrow. The result is client-side state and is not persisted.
- When a level has `challengeTests`, the form shows a **Run tests** button.
  Running the tests:
  1. initializes the selected runtime in a fresh Web Worker (JavaScript or
     local Pyodide for Python);
  2. calls the named function once per case, in order, with the case's JSON
     arguments;
  3. passes a case when the JSON-compatible return value deeply equals `expected`
     (primitives use `Object.is`; arrays and plain objects are compared
     member by member);
  4. reports each case as passed, failed (with expected and actual values),
     or errored (with the thrown message).
- A syntax error, or code that never defines `functionName`, fails every case
  with one message that says what went wrong. Python runtime initialization
  has a separate 60-second limit; runtime assets are served by the app and do
  not require a separate Python service.
- A run that takes more than 2 seconds after runtime initialization is
  stopped. Every case fails with a "took too long" message, so an infinite
  loop never freezes the page.
- **Submit solution** on a level with tests runs the tests first. It then
  posts the code with `isPassed: true` only when every case passed. On a
  level without tests, submit posts `isPassed: false`, as before.
- Results are announced to screen readers through a `role="status"` live
  region (`TestResults`) that is in the page from the first render and empty
  until a run starts. It says "Running tests…" when a run starts, then
  "N of M tests passed." Every run is announced, even when the result is the
  same as the last one, because "Running tests…" comes between. Editing the
  code clears the results without announcing anything.
- The per-case results follow the buttons in reading order. Each case is a
  list item that starts with "Passed:" or "Failed:" in text, not only a
  ✓/✗ icon.
- While tests run or a submission is in flight, Run tests and Submit are
  `aria-disabled`, not `disabled`, so focus stays on the button that was
  pressed. Submit outcomes and errors are announced through a second
  always-present `role="status"` region.
- When `challengeTests` does not match the `ChallengeTests` shape, the form
  says the tests could not be loaded and does not offer Run tests. Submitting
  still works and posts `isPassed: false`.
- After a test run, the form offers one optional AI action. When tests
  are still failing it is **Small nudge**, which asks the configured
  Classroom API for one short conceptual question without code or
  step-by-step instructions. Once all challenge tests pass, it becomes
  **Explain this**, which breaks down why the submitted code is correct. The
  current challenge, code, selected language, and test results are sent only
  to the configured Classroom API; its tutor prompt matches JavaScript or
  Python. No AI response is stored with the submission. The **Use
  Phi-4 mini (lighter)** checkbox selects `phi4-mini` instead of the configured
  default model and is remembered in this browser. The Classroom API uses an
  OpenAI-compatible chat completions endpoint.
- If the Classroom API is unavailable or not configured, the existing
  challenge and submission flow still work and the UI shows a brief
  unavailable message.

## UI states

`SubmissionForm` has one `status` value. The results panel shows the latest
run until the code changes.

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> running: Run tests
  running --> idle: results shown
  idle --> submitting: Submit (runs tests first)
  submitting --> idle: 201, results stay visible
  submitting --> error: 400 / 500 / network
  error --> submitting: Submit
  error --> idle: edit code
```

## Examples

Level 1 asks for `greet(name)` that returns `"Hello, <name>!"`.
Level 2 asks for `add(a, b)` that returns the sum of two numbers.
Level 3 asks for `isEven(number)` and tests zero, positive even and odd
numbers, and a negative even number.
Level 4 asks for unique values while preserving their original order.
Level 5 totals sale amounts by category. Level 6 checks whether brackets are
balanced and correctly nested.

| State / input | Behavior |
|---|---|
| `function greet(n) { return "Hello, " + n + "!"; }` | 3/3 pass; submit stores `isPassed: true` |
| `function greet(n) { return "Hi " + n; }` | 3/3 fail, each showing expected vs actual; `isPassed: false` |
| `function greet(n) { throw new Error("nope") }` | each case errors with `nope` |
| `function greet(n) {` (syntax error) | every case fails with the syntax error message |
| Code defines `hello`, not `greet` | every case fails: "`greet` is not defined as a function" |
| `function greet() { while (true) {} }` | stopped after 2 s; every case fails as "took too long" |
| `function add(a, b) { return a + b; }` on level 2 | 3/3 pass |
| `function isEven(n) { return n % 2 === 0; }` on level 3 | 4/4 pass |
| `function uniqueValues(items) { return [...new Set(items)]; }` on level 4 | 3/3 pass |
| `function totalByCategory(sales) { return sales.reduce((totals, sale) => ({ ...totals, [sale.category]: (totals[sale.category] || 0) + sale.amount }), {}); }` on level 5 | 3/3 pass |
| `function hasBalancedBrackets(text) { const pairs = { ")": "(", "]": "[", "}": "{" }; const stack = []; for (const char of text) { if ("([{".includes(char)) stack.push(char); else if (char in pairs && stack.pop() !== pairs[char]) return false; } return stack.length === 0; }` on level 6 | 6/6 pass |
| `def greet(name): return f"Hello, {name}!"` on level 1 | 3/3 pass |
| `def add(a, b): return a + b` on level 2 | 3/3 pass |
| `def isEven(n): return n % 2 == 0` on level 3 | 4/4 pass |
| `def uniqueValues(items): return list(dict.fromkeys(items))` on level 4 | 3/3 pass |
| Expected `[1, 2]`, actual `[1, 2]` | passes (deep equality, not `===`) |

Level 5's Python solution can use the standard library:

```python
from collections import defaultdict

def totalByCategory(sales):
    totals = defaultdict(int)
    for sale in sales:
        totals[sale["category"]] += sale["amount"]
    return dict(totals)
```

Level 6's Python solution can use a list as a stack:

```python
def hasBalancedBrackets(text):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for char in text:
        if char in "([{":
            stack.append(char)
        elif char in pairs:
            if not stack or stack.pop() != pairs[char]:
                return False
    return not stack
```

## Verify

- `pnpm test`: `packages/domain/tests/run-challenge-tests.test.ts` covers the
  grader and `challenge-schema.test.ts` covers the shape.
- `pnpm test:integration`: `tests/integration/levels.test.ts` stores a level
  with `challengeTests`, reads it back, and grades its examples.
- `pnpm typecheck`, `pnpm build`.
- Browser drill (with `pnpm dev`, then `pnpm --filter @project/migrate seed`): on level 1, run the
  starter code (all fail), the correct solution (all pass), and
  `while(true){}` (stopped at 2 s, page stays responsive). Submit the
  passing solution and check that `GET /api/submissions` shows
  `isPassed: true`.
- On level 2, run `function add(a, b) { return a + b; }` and verify all
  three tests pass; run `function add(a, b) { return a - b; }` and verify
  the failing cases are identified.
- On level 3, run `function isEven(n) { return n % 2 === 0; }` and verify
  all four tests pass; run `function isEven(n) { return n > 0; }` and verify
  the failing cases are identified.
- After running `pnpm db:seed`, verify the catalog has 6 levels across three
  difficulty groups, the original first three still have their existing
  titles and challenges, and obsolete levels and submissions are removed.
- On levels 4–6, run the solutions in the Examples table and verify every
  case passes; change each solution's behavior and verify failing cases are
  identified.
- Select Python on levels 1–6, verify the `def` starter and Python syntax
  highlighting, then run equivalent solutions from the Examples table and
  verify the same test cases pass. On one level, use a non-terminating loop
  and verify it is stopped without freezing the page.
- Keyboard drill: Tab into the editor, type, then Tab out to Run tests.
  Press Enter: focus stays on Run tests while the tests run.
- Screen-reader drill (VoiceOver or NVDA): Run tests announces "Running
  tests…" then the summary; running again with the same code announces it
  again; reading forward from the buttons reaches each case.
- `pnpm test` also runs `apps/web/tests/test-results.test.tsx`, which finds
  the live region by role and checks it is the same element before and
  after a run.
- Optional AI drill: configure the Classroom API URL and key, open a
  challenge, run a failing solution, select **Use Phi-4 mini (lighter)** and
  use **Small nudge**; verify the model responds. Run a passing solution and
  use **Explain this** with the checkbox off. Without Classroom API
  configuration, confirm the normal test and submit actions still work.

## Constraints & decisions

- Code runs in the player's browser, not on the server, and `isPassed` is
  self-reported by the client. See
  [ADR-0012](../../adr/0012-client-side-challenge-runner.md).
- Tests are data (JSON args and expected values), not code. So the server
  never stores or evaluates test code, and the grader can only compare JSON
  values. Challenges that need `undefined`, functions, or class instances as
  expected values are not supported.
- `@project/domain/challenge` is a separate entry point, because the main
  `@project/domain` index imports Prisma and cannot be bundled for the browser.
- The editor uses the official `codemirror` packages with a small wrapper,
  not a third-party React binding.
- The 2-second limit applies to the whole run, not to each case. The clock
  starts after the selected runtime is ready, so loading Pyodide isn't
  counted against the player.
- The worker is a standalone module asset because Pyodide requires a module
  worker; framework-bundled classic workers are not supported.
- A syntax error message comes from the engine compiling the wrapped code,
  so it can name a token past the player's last line (an unclosed `{`
  reports `Unexpected token ')'`). Showing a precise location would need a
  separate parser.

## Out of scope

- Server-side grading, or checking `isPassed` on the server: see the ADR.
- Persisting test completion or enforcing progression on direct URL visits.
- Capturing `console.log` output, languages other than JavaScript and Python,
  and tests or starter code beyond the six-level demo.
- Storing submissions: see [submissions.md](../submissions/submissions.md).
- Automatic code changes and AI help before a test run.

## Optional Classroom API setup

Set `CLASSROOM_AI_URL` and `CLASSROOM_AI_KEY` in the web app environment to
connect an OpenAI-compatible Classroom API. The default model is `mistral`;
set `CLASSROOM_AI_MODEL` to use a different default. Select **Use Phi-4 mini
(lighter)** in the challenge form to request `phi4-mini`; the preference is
stored in the browser. The feature is optional: the rest of the challenge
works normally when the Classroom API is unavailable.

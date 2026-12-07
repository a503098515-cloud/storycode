---
type: feature
---

# A stage with challenge tests grades the player's Python code in the browser

## Why

A player learns more when the game tells them whether their code works, not
only that it was saved. Each stage gives a small Python function to write in
a real code editor, and unit tests show which inputs give the expected
output.

## Where it lives

- `packages/db/prisma/migrations/0004_level_stages.sql`: the
  `Stage.starterCode` and `Stage.challengeTests` columns
- `packages/domain/src/schemas/challenge.ts`: `ChallengeTests`, the Zod
  shape of a stage's tests
- `packages/domain/src/challenge/run-tests.ts`: `runChallengeTests`, the
  grader, given a loaded Pyodide instance
- `packages/domain/src/challenge/index.ts`: the `@project/domain/challenge`
  entry point, safe to import in the browser
- `apps/web/lib/challenge.worker.ts`: the Web Worker that loads Pyodide and
  runs the grader
- `apps/web/lib/run-in-worker.ts`: keeps the worker warm and enforces the
  time limit
- `apps/web/scripts/prepare-pyodide.mjs`: copies Pyodide into
  `public/pyodide/` at build time
- `apps/web/components/CodeEditor.tsx`: the CodeMirror editor
- `apps/web/components/SubmissionForm.tsx`: the editor, Run tests and Submit
- `apps/web/components/TestResults.tsx`: the live-region summary and the
  result for each case

## Behavior

- A stage's `challengeTests` is either `null` or
  `{ functionName, cases: [{ args, expected }] }`, with 1–50 cases.
  `functionName` is a Python identifier, such as `is_even`. `args` and
  `expected` are JSON values.
- The solution box is a CodeMirror editor with **Python** highlighting and
  indentation. A visible "Python" label sits above the editor, and the
  editor's accessible name is "Your solution (Python)". The editor starts
  with the stage's `starterCode`, or empty when that is `null`. Tab moves
  focus out of the editor, so it is not a keyboard trap.
- Python loads in the background when a stage's editor first appears.
  Pressing Run tests before Python has loaded shows "Loading Python…" in
  the results live region. The run then starts by itself once Python is
  ready.
- When a stage has `challengeTests`, the form shows a **Run tests** button.
  Running the tests:
  1. runs the player's code in a fresh Python namespace in the worker;
  2. calls `functionName(*args)` once per case, in order, with each JSON
     argument converted to Python (`null` becomes `None`, arrays become
     lists, objects become dictionaries);
  3. converts the return value back to JSON (tuples become lists) and
     passes the case when it deeply equals `expected`;
  4. reports each case as passed, failed (with expected and actual values,
     shown in Python notation such as `True`, `None` or `['a', 'b']`), or
     errored (with the last line of the Python traceback, such as
     `ZeroDivisionError: division by zero`).
- A syntax error, or code that never defines `functionName`, fails every case
  with one message that says what went wrong. The message for a syntax error
  includes its line number.
- A run that takes more than 2 seconds is stopped. Every case fails with a
  "took too long" message, so an infinite loop never freezes the page. The
  next run starts a new worker.
- **Submit solution** runs the tests first. It then posts the code with
  `isPassed: true` only when every case passed. A passing submission saves
  progress (see [stages.md](stages.md)). On a stage without tests, submit
  posts `isPassed: false`.
- Results are announced to screen readers through a `role="status"` live
  region (`TestResults`) that is in the page from the first render and empty
  until a run starts. It says "Running tests…" when a run starts, then
  "N of M tests passed." Every run is announced, even when the result is the
  same as the last one, because "Running tests…" comes between. Editing the
  code clears the results without announcing anything.
- The results for each case come after the buttons in reading order. Each
  case is a list item that starts with "Passed:" or "Failed:" in text, not
  only a ✓/✗ icon.
- While tests run or a submission is in flight, Run tests and Submit are
  `aria-disabled`, not `disabled`, so focus stays on the button that was
  pressed. They keep a visible focus outline. Submit outcomes and errors
  are announced through a second `role="status"` region that is always
  present.
- When `challengeTests` does not match the `ChallengeTests` shape, the form
  says the tests could not be loaded and does not offer Run tests. Submitting
  still works and posts `isPassed: false`.
- After a test run, the form offers one optional local AI action. While
  tests are still failing it is **Small nudge**, which asks the configured
  Ollama model for one short question about the idea, with no code and no
  step-by-step instructions. Once every test passes, it becomes **Explain
  this**, which breaks down why the submitted Python code is correct. The
  current challenge, code and test results are sent only to the configured
  Ollama endpoint. No AI response is stored with the submission. The **Use
  Phi-4 mini (lighter)** checkbox selects `phi4-mini` instead of the
  configured default model, and this browser remembers the choice. The AI
  answer is announced through a `role="status"` region that is always
  present in the AI help section.
- If Ollama is not installed or running, or doesn't have the configured
  model, the challenge and submission flow still work and the UI shows a
  short "unavailable" message.

## UI states

`SubmissionForm` has one `status` value. The results panel shows the latest
run until the code changes.

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> loadingPython: Run tests (Python not loaded)
  loadingPython --> running: Python ready
  idle --> running: Run tests
  running --> idle: results shown
  idle --> submitting: Submit (runs tests first)
  submitting --> idle: 201, results stay visible
  submitting --> error: 400 / 409 / 500 / network
  error --> submitting: Submit
  error --> idle: edit code
```

## Examples

Level 1, stage 1 asks for `greet(name)` that returns `"Hello, <name>!"`.

| State / input | Behavior |
|---|---|
| `def greet(name):\n    return f"Hello, {name}!"` | 3/3 pass; submit stores `isPassed: true` |
| `def greet(name):\n    return "Hi " + name` | 3/3 fail, each showing expected vs actual; `isPassed: false` |
| `def greet(name):\n    raise ValueError("nope")` | each case errors with `ValueError: nope` |
| `def greet(name)` (missing colon) | every case fails with `SyntaxError` and its line number |
| Code defines `hello`, not `greet` | every case fails: "`greet` is not defined as a function" |
| `def greet(name):\n    while True: pass` | stopped after 2 s; every case fails as "took too long" |
| `def is_even(n):\n    return n % 2 == 0` on level 3, stage 1 | 4/4 pass |
| Expected `[1, 2]`, function returns `(1, 2)` | passes (the tuple becomes a list) |
| Expected `null`, function has no `return` | passes (`None` is `null`) |
| First Run tests on a new device | "Loading Python…", then "Running tests…", then the summary |

## Verify

- `pnpm test`: `packages/domain/tests/run-challenge-tests.test.ts` runs the
  grader against Pyodide in Node, and `challenge-schema.test.ts` covers the
  shape.
- `pnpm test`: `apps/web/tests/test-results.test.tsx` finds the live region
  by role and checks that it is the same element before and after a run. It
  checks that Submit keeps focus and `aria-disabled` while submitting, and
  that the AI answer region is present before an answer arrives.
- `pnpm test:integration`: `tests/integration/stages.test.ts` stores a stage
  with `challengeTests` and reads it back.
- `pnpm typecheck`, `pnpm build`. `apps/web/public/pyodide/` is filled by
  the build.
- Browser drill (with `pnpm dev`, then `pnpm db:seed`): on level 1,
  stage 1, check that the "Python" label is visible. Run the starter code
  (all fail), the correct solution (all pass) and `while True: pass`
  (stopped at 2 s, page stays responsive). With a cold cache (DevTools →
  disable cache), see "Loading Python…" first.
- Keyboard drill: Tab into the editor, type, then Tab out to Run tests.
  Press Enter: focus stays on Run tests while the tests run. Tab to Submit
  and press Enter: focus stays on Submit, and its outline stays visible.
- Screen-reader drill (VoiceOver or NVDA): the editor is read as "Your
  solution (Python)". Run tests announces "Running tests…" and then the
  summary. Running again with the same code announces it again. Reading
  forward from the buttons reaches each case.
- Optional AI drill: install Ollama, pull the configured default model and
  `phi4-mini`, then run `ollama serve`. Run a failing solution, select **Use
  Phi-4 mini (lighter)** and use **Small nudge**: the screen reader reads
  the answer. Run a passing solution and use **Explain this** with the
  checkbox off. Without Ollama, the normal test and submit actions still
  work.

## Constraints & decisions

- Code runs in the player's browser with Pyodide, not on the server, and
  `isPassed` is reported by the client. See
  [ADR-0015](../../adr/0015-python-runner-pyodide.md).
- Tests are data (JSON arguments and expected values), not code. The server
  never stores or runs test code, and the grader can only compare JSON
  values. Challenges whose expected value is a set, a class instance or a
  float compared with a tolerance are not supported.
- Python is the only challenge language. The editor's label and accessible
  name say so, so the player never has to guess.
- `@project/domain/challenge` is a separate entry point, because the main
  `@project/domain` index imports Prisma and cannot be bundled for the
  browser.
- The editor uses the official `codemirror` packages
  (`@codemirror/lang-python` for Python) with a small wrapper, not a
  third-party React binding.
- The 2-second limit applies to the whole run, not to each case. The clock
  starts once Python has loaded, so a slow first download is not counted
  against the player.

## Out of scope

- Server-side grading, or checking `isPassed` on the server: see the ADR.
- Stages, unlocking and saved progress: see [stages.md](stages.md).
- Capturing `print()` output, third-party Python packages (`micropip`), and
  any language other than Python.
- Storing submissions: see [submissions.md](../submissions/submissions.md).
- Cloud-hosted model providers, automatic code changes, and AI help before a
  test run.

## Optional Ollama setup

The feature requires Ollama installed and running on the same machine as the
web app, with its configured default model downloaded. The default model is
`mistral`; `phi4-mini` is an optional smaller alternative for lower-resource
machines. No API key or cloud account is needed.

```bash
ollama pull mistral
ollama pull phi4-mini
ollama serve
```

The web app defaults to `http://127.0.0.1:11434` and `mistral`. Set
`OLLAMA_BASE_URL` or `OLLAMA_MODEL` in the environment when using a different
local endpoint or default model. Select **Use Phi-4 mini (lighter)** in the
challenge form to use `phi4-mini` for AI help; the preference is stored in
the browser. The feature is optional: the rest of the challenge works
normally when Ollama is unavailable.

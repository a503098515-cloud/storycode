---
type: feature
---

# A stage's challenge tests grade the player's code in Python or JavaScript

## Why

A player learns more when the game tells them whether their code works, not
only that it was saved. Each stage gives a small function to write in a
real code editor, in the language the player chose, and unit tests show
which inputs give the expected output. Python is the default because it is
the usual first language. JavaScript is there for players whose class or
goals use it. Java, C++ and C are planned (see
[ADR-0016](../../adr/0016-server-code-runner.md), proposed).

## Where it lives

- `packages/db/prisma/migrations/0004_level_stages.sql`: the
  `Stage.starterCode` and `Stage.challengeTests` columns
- `packages/domain/src/schemas/challenge.ts`: `ChallengeTests`, the Zod
  shape of a stage's tests
- `packages/domain/src/challenge/run-python.ts` and `run-javascript.ts`:
  the two graders, which share `deepEqual` and the result shape
- `packages/domain/src/challenge/signature.ts`: function names and starter
  code for each language, generated from a stage's signature
- `packages/domain/src/challenge/results.ts`: the result shape,
  `deepEqual` and how values are shown in each language
- `packages/domain/src/schemas/language.ts`: `Language`
  (`"python" | "javascript"`)
- `apps/web/app/api/language/route.ts`: `PUT /api/language` saves the
  player's choice on `User.language`
- `apps/web/components/LanguageProvider.tsx` and `LanguagePicker.tsx`:
  the saved choice, shared by every stage on the page, and the radio group
  above the story
- `packages/domain/src/challenge/index.ts`: the `@project/domain/challenge`
  entry point, safe to import in the browser
- `apps/web/lib/challenge.worker.ts`: the Web Worker that runs JavaScript
- `apps/web/public/python-worker.mjs`: the module worker that loads Pyodide
  from `/pyodide/` and runs Python. It is a static file because the
  Turbopack dev server cannot bundle a module worker that imports Pyodide.
- `apps/web/lib/run-in-worker.ts`: starts the right worker, keeps the
  Python one warm, enforces the time limit and grades Python's output
- `apps/web/scripts/prepare-pyodide.mjs`: copies Pyodide into
  `public/pyodide/` at build time
- `apps/web/components/CodeEditor.tsx`: the CodeMirror editor
- `apps/web/components/SubmissionForm.tsx`: the editor, Run tests and Submit
- `apps/web/components/TestResults.tsx`: the live-region summary and the
  result for each case

## Behavior

- The player picks a language with the **Language** control above the
  story, a radio group: **Python** (the default) and **JavaScript**. The
  choice is saved on the player's account (`User.language`) as soon as it
  changes, so it follows them to other devices. It applies to every stage.
  If saving fails, the choice switches back and the control says why.
- Both languages run in the player's browser.
- Every stage has `challengeTests`:
  `{ functionName, signature, cases: [{ args, expected }] }`, with 1–50
  cases.
  - `functionName` is written in snake_case (`is_even`). Python uses it as
    written. JavaScript uses camelCase (`isEven`).
  - `signature` gives each parameter's name and type and the return type,
    from `int`, `bool`, `string`, `int[]`, `string[]` and
    `map<string,int>`.
  - `args` and `expected` are JSON values, shared by both languages, so
    the tests are written once. Every case must match the signature; the
    schema rejects one that does not.
- Starter code for each language is generated from the signature: Python
  gets type hints (`def is_even(n: int) -> bool:`) and JavaScript a JSDoc
  comment, each with a "your code here" comment. A stage can override it
  with its own `starterCode[language]`.
- The solution box is a CodeMirror editor with highlighting and indentation
  for the chosen language. A visible label above the editor names the
  language, and the editor's accessible name is "Your solution (<language>)".
  The editor starts with that language's starter code. Tab indents, as
  Python needs. Pressing Esc and then Tab moves focus out of the editor, so
  it is not a keyboard trap, and a hint under the label says so.
- Switching language swaps the editor to that language. Code typed in the
  other languages is kept for the stage until the page is reloaded, so
  switching back loses nothing. Results clear without an announcement, and
  the challenge text shows the function name in the new language's style.
- For Python, the runtime loads in the background when a stage's editor
  first appears. Pressing Run tests before it has loaded shows "Loading
  Python…" in the results live region, and the run then starts by itself.
  JavaScript needs no download.
- The form shows a **Run tests** button.
  Running the tests calls the function once per case, in order, and passes
  a case when the return value deeply equals `expected` (arrays and objects
  are compared member by member). Each case is reported as passed, failed
  (with expected and actual values) or errored (with the error message).
  - **Python**: the code runs in a fresh namespace. `functionName(*args)`
    is called with JSON converted to Python (`null` becomes `None`, arrays
    become lists, objects become dictionaries). The return value is
    converted back (tuples become lists). Values are shown in Python
    notation (`True`, `None`, `['a', 'b']`). Errors show the last line of
    the traceback (`ZeroDivisionError: division by zero`).
  - **JavaScript**: the code runs in strict mode, primitives are compared
    with `Object.is`, and values are shown as JSON.
- A syntax error, or code that never defines the function, fails every case
  with one message that says what went wrong, including a line number
  wherever the language reports one.
- A run that takes more than 2 seconds is stopped. Every case fails with a
  "took too long" message, so an infinite loop never freezes the page. The
  next run starts a new worker (for Python, that means loading Python
  again).
- **Submit solution** runs the tests first. It then posts the code with
  `isPassed: true` only when every case passed. A passing submission saves
  progress (see [stages.md](stages.md)), whichever language it was
  written in. The submission records its `language`.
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
  says the stage's tests couldn't be loaded and does not offer Run tests.
  Submitting still works and posts `isPassed: false`.
- After a test run, the form offers one optional local AI action. While
  tests are still failing it is **Small nudge**, which asks the configured
  Ollama model for one short question about the idea, with no code and no
  step-by-step instructions. Once every test passes, it becomes **Explain
  this**, which breaks down why the submitted code is correct. The
  prompt names the language. The
  current challenge, code and test results are sent only to the configured
  Ollama endpoint. No AI response is stored with the submission. The **Use
  Phi-4 mini (lighter)** checkbox selects `phi4-mini` instead of the
  configured default model, and this browser remembers the choice. The AI
  answer is announced through a `role="status"` region that is always
  present in the AI help section.
- If Python cannot load (for example the download fails), every case fails
  with "Python couldn't load…", and JavaScript still works.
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
  idle --> idle: switch language (results cleared)
  error --> submitting: Submit
  error --> idle: edit code
```

## Examples

Level 1, stage 1 asks for `greet(name)` that returns `"Hello, <name>!"`.
Examples are Python unless marked.

| State / input | Behavior |
|---|---|
| `def greet(name):\n    return f"Hello, {name}!"` | 3/3 pass; submit stores `isPassed: true` |
| `def greet(name):\n    return "Hi " + name` | 3/3 fail, each showing expected vs actual; `isPassed: false` |
| `def greet(name):\n    raise ValueError("nope")` | each case errors with `ValueError: nope` |
| `def greet(name)` (missing colon) | every case fails with `SyntaxError` and its line number |
| Code defines `hello`, not `greet` | every case fails: "`greet` is not defined as a function" |
| `def greet(name):\n    while True: pass` | stopped after 2 s; every case fails as "took too long" |
| `def is_even(n):\n    return n % 2 == 0` on level 3, stage 1 | 4/4 pass |
| Switch to JavaScript on level 1, stage 1 | editor shows `function greet(name) {…}`, label "Your solution (JavaScript)"; results cleared |
| `` function greet(n) { return `Hello, ${n}!`; } `` (JavaScript) | 3/3 pass; submission stored with `language: "javascript"` |
| Switch back to Python | the Python code typed earlier is still there |
| Choose JavaScript, sign in on another device | JavaScript is already selected |
| Expected `[1, 2]`, function returns `(1, 2)` | passes (the tuple becomes a list) |
| Expected `null`, function has no `return` | passes (`None` is `null`) |
| First Run tests on a new device | "Loading Python…", then "Running tests…", then the summary |

## Verify

- `pnpm test`: `packages/domain/tests/run-python.test.ts` runs the Python
  grader against Pyodide in Node, `run-javascript.test.ts` the JavaScript
  one, and `challenge-schema.test.ts` covers the shape.
- `pnpm test`: `apps/web/tests/test-results.test.tsx` finds the live region
  by role and checks that it is the same element before and after a run. It
  checks that Submit keeps focus and `aria-disabled` while submitting, and
  that the AI answer region is present before an answer arrives.
- `pnpm test`: `packages/domain/tests/signature.test.ts` checks the
  function names and generated starter code for both languages.
- `pnpm test:integration`: `tests/integration/story.test.ts` grades a
  reference solution for every seeded stage in both languages, and checks
  that the starter code fails.
- `pnpm typecheck`, `pnpm build`. `apps/web/public/pyodide/` is filled by
  the build.
- Browser drill (with `pnpm dev`, then `pnpm db:seed`): on level 1,
  stage 1, check that the editor is labelled "Your solution (Python)".
  Run the starter code (all fail), the correct solution (all pass),
  `while True: pass` (stopped at 2 s, page stays responsive) and a missing
  colon (`SyntaxError` with its line). With a cold cache (DevTools →
  disable cache), see "Loading Python…" first. Switch to JavaScript, pass
  a stage, reload, and check that JavaScript is still selected.
- Keyboard drill: Tab into the editor, type, press Tab (it indents), then
  Esc and Tab to reach Run tests.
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

- Code runs in the player's browser (Pyodide for Python), not on the
  server, and `isPassed` is reported by the client. See
  [ADR-0015](../../adr/0015-python-runner-pyodide.md).
- Tests are data (JSON arguments and expected values), not code. The server
  never stores or runs test code, and the grader can only compare JSON
  values. Challenges whose expected value is a set, a class instance or a
  float compared with a tolerance are not supported.
- Tests are shared JSON plus a typed signature, so a stage is written
  once for every language. Adding a language (Java, C++ and C are proposed
  in ADR-0016) means a grader, a starter template and a CodeMirror
  package, with no content rewrite.
- Tab indents rather than leaving the editor, because Python code depends
  on indentation. CodeMirror's Esc-then-Tab escape keeps the editor from
  being a keyboard trap.
- The Python worker stays loaded between runs, so only the first run waits
  for the download. JavaScript gets a fresh worker for each run, as before.
- The editor's label and accessible name always name the language, so the
  player never has to guess.
- The language is saved on the account, not in the browser, because it is
  part of how the player learns, not a display setting.
- `@project/domain/challenge` is a separate entry point, because the main
  `@project/domain` index imports Prisma and cannot be bundled for the
  browser.
- The editor uses the official `codemirror` packages
  (`@codemirror/lang-python` and `lang-javascript`) with a small wrapper,
  not a third-party React binding.
- The 2-second limit applies to the whole run, not to each case. The clock
  starts once Python has loaded, so a slow first download is not counted
  against the player.

## Out of scope

- Server-side grading, or checking `isPassed` on the server: see the ADR.
- Stages, unlocking and saved progress: see [stages.md](stages.md).
- Capturing printed output, reading input (`input()`), third-party
  packages, and languages other than Python and JavaScript (Java, C++ and
  C: see ADR-0016, proposed).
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

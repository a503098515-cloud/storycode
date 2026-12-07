# ADR-0015: Challenges are written in Python, run with Pyodide in a Web Worker

## Status

Proposed. Once accepted, this supersedes
[ADR-0012](0012-client-side-challenge-runner.md).

## Context

The game teaches Python, and beginners need to see the language name in the
editor. ADR-0012 ran JavaScript in the browser with `new Function`. Its
reasons for grading on the client still hold: the code is untrusted, a
server sandbox would be a separate service to build and pay for, and Vercel
functions are not an isolation boundary. Browsers do not run Python
natively, though.

The options were:

1. **Pyodide**: CPython compiled to WebAssembly. It runs in a Web Worker
   with no server work. The download is about 6–10 MB the first time,
   after which the browser caches it.
2. **Another Python-in-JS interpreter (Skulpt, Brython)**: smaller, but
   these are not CPython. Error messages, string methods and integer
   behavior differ from the Python a player will meet outside the game.
3. **A server-side sandbox (a container or an isolate per run)**: real
   isolation and nothing extra for the player to download, but it is a new
   hosted service and needs a security review.

## Decision

Use Pyodide in a Web Worker. Everything else in ADR-0012 stays the same:

- Tests are still JSON data (`functionName`, `args` and `expected`) stored
  on the stage, never code. The grader converts each `args` list to Python
  values, calls the player's function, converts the result back, and
  compares it with the same deep-equality rule. `None` becomes `null`,
  tuples become lists, and dictionaries become objects.
- The worker is kept warm between runs, because loading Pyodide takes
  seconds. The page starts it when a stage's editor first appears. The
  2-second limit starts once the worker reports that it is ready. A run
  that goes over the limit terminates the worker, and the next run starts a
  new one.
- Pyodide's files are copied from the `pyodide` npm package into
  `apps/web/public/pyodide/` at build time, by a script like
  `prepare-prisma-runtime.mjs`. They are served from our own domain: no
  third-party CDN at runtime, and no player traffic goes to anyone else.
- `isPassed` is still reported by the client and stored without being
  checked.
- Python is the only challenge language. The JavaScript grader
  (`new Function`) is removed.

New dependencies: `pyodide` (the runtime) and `@codemirror/lang-python`
(syntax highlighting).

## Consequences

- **Easier**: real CPython, so error messages and behavior match what
  learners will see everywhere else. There is still no new service.
- **Harder**: the first run on a device waits for a multi-megabyte
  download, so the UI needs a "Loading Python…" state. The deploy is about
  10 MB larger. Unit-testing the grader in Node loads Pyodide, which adds a
  few seconds to `pnpm test`.
- **Unchanged tradeoff**: `isPassed` and stage progress can be forged by
  calling the API directly. That is still acceptable for a single-player
  learning game.

## Revisit when

The same trigger as ADR-0012: passing starts to gate something other
players can see, or players can run each other's code. A cross-origin
isolated page (for a `SharedArrayBuffer` interrupt that avoids a worker
restart) would also need a new decision, because it changes the site's
headers.

## See also

- `docs/specs/levels/coding-challenge.md`: the grading behavior.
- `docs/specs/levels/stages.md`: the progress that passing unlocks.

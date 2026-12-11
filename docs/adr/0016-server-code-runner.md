# ADR-0016: C, C++ and Java run on a self-hosted Piston sandbox, behind the web app

## Status

Proposed. This extends [ADR-0012](0012-client-side-challenge-runner.md) and
[ADR-0015](0015-python-runner-pyodide.md). Python and JavaScript stay in the
browser.

## Context

Players can choose C, C++ or Java as well as Python and JavaScript. These
three languages need a compiler. In the browser that means very large
downloads: Clang in WebAssembly is roughly 30–60 MB, and CheerpJ for Java
is large and has its own license terms. So they have to run on a server.
Running untrusted native code needs a real sandbox, with no network
access, CPU, memory and process limits, and a throwaway filesystem.
Vercel functions are not that.

The options were:

1. **Piston** (open source, MIT): one container with languages installed
   as packages and a small JSON API (`POST /api/v2/execute`). It sandboxes
   each run with `isolate` (cgroups and namespaces).
2. **Judge0** (open source, GPL): more features, but it needs Postgres,
   Redis and worker processes as well as its server.
3. **Judge0's hosted API**: nothing to run, but players' code goes to a
   third party, and its free tier has daily limits.

## Decision

- **Self-host Piston** on a container host that allows privileged
  containers (a small VM or Azure Container Instances), with only C (gcc),
  C++ (g++) and Java (OpenJDK) installed.
- **Piston is never exposed to browsers.** The browser posts to
  `POST /api/run` on our web app. That route:
  1. requires a session;
  2. checks the request with Zod (`stageId`, `language` and code of at most
     10,000 characters);
  3. limits each player to 20 runs a minute, counted in Postgres so the
     limit holds across serverless instances;
  4. builds the program (described below) and calls Piston over a private
     URL with a shared secret header;
  5. compares the output with the stage's `expected` values;
  6. returns the same result shape as the browser graders.
- **The test harness is generated, not written by hand.** Each stage
  declares a language-neutral signature (parameter and return types from a
  small set: `int`, `bool`, `string`, `int[]`, `string[]`,
  `map<string,int>`). For each compiled language the server creates the
  function's starter code and a `main` that calls the player's function
  once per case, with the arguments written as literals. It prints one JSON
  line per case, between markers. Tests stay JSON data, written once for
  all five languages.
- **Limits**: 10 seconds to compile and 2 seconds to run all cases, 256 MB
  of memory, no network, and output capped at 64 KB.
- **For these languages, the server decides `isPassed`.** When a
  submission is in C, C++ or Java, `POST /api/submissions` runs the tests
  itself and stores that result, ignoring the `isPassed` the client sent.
  Python and JavaScript keep the client-reported value (ADR-0012).
- **The seam**: `CODE_RUNNER_URL` and `CODE_RUNNER_TOKEN`.
  - When they are not set, in development, a local stand-in compiles and
    runs code with the developer's own `gcc`, `g++` or `javac`, if they are
    installed. It runs in a temporary directory with the same time limits.
    It refuses to start in production, like the identity stub.
  - A language whose compiler is missing shows as unavailable in the
    picker.
  - Tests use an in-memory fake runner.

New dependencies: none in the repo. Piston is an operated service.

## Consequences

- **Easier**: real compilers and real error messages. One runner covers all
  three languages, and adding Go or Rust later is a Piston package and a
  harness template. Results for compiled languages cannot be forged.
- **Harder**: the team runs and pays for a container host (a small VM is
  enough for a class) and keeps Piston updated. A run waits for a network
  round trip and a compile (about 1–3 s), so the UI needs a "Compiling…"
  state. Each stage needs a typed signature.
- **Content limits**: a type that a language has no natural form for is
  left out for that language. C has no map, so a stage whose signature uses
  `map<string,int>` is not offered in C, and the picker suggests C++.
  Strings returned from C use a caller-provided buffer, which the generated
  starter code explains.
- **Availability**: if the runner is down, C, C++ and Java show "The code
  runner is unavailable right now", and Python and JavaScript are not
  affected.

## Revisit when

Run volume outgrows one VM, the runner needs to scale to zero, or Python
and JavaScript should be graded on the server too (see ADR-0012's trigger).

## See also

- `docs/specs/levels/coding-challenge.md`: the grading behavior.
- `docs/specs/seams.md`: the code-runner seam row.
- `docs/specs/deploy.md`: hosting the runner.

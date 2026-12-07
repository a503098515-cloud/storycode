---
type: feature
---

# Each level is a story chapter of three stages, unlocked in order and saved automatically

## Why

A player should be able to close the tab, come back later, and pick up
where they left off, without choosing their level by hand. Each level tells
one part of a single story. Its three stages are small coding challenges
that move that part of the story forward, so passing one opens the next.

## Where it lives

- `packages/db/prisma/migrations/0004_level_stages.sql`: the `Stage` and
  `StageCompletion` tables and `Submission.stageId`. It also moves each
  level's starter code and tests onto its first stage.
- `packages/db/prisma/schema.prisma`: `Stage`, `StageCompletion`
- `packages/domain/src/queries/stages.ts`: `listLevelsWithStages(userId)`
  and `stageStatus` (the unlock rule)
- `packages/domain/src/queries/submission.ts`: `createSubmission` writes the
  completion in the same transaction
- `packages/domain/src/schemas/submission.ts`: `CreateSubmission` takes
  `stageId`
- `apps/web/app/api/levels/route.ts`: returns stages with each one's status
  for the signed-in player
- `apps/web/components/LevelList.tsx`: the stage stepper and the editor for
  the current stage
- `apps/web/app/page.tsx`: the "Continue: Level N, Stage M" summary, which
  replaces `ProgressForm`
- `apps/migrate/src/seed.ts`: the story arc (8 levels × 3 stages)

## Behavior

- A **level** has exactly three **stages**, ordered 1–3. Each stage has its
  own title, story text, challenge text, Python starter code and
  `challengeTests`. The test shape and grading are described in
  [coding-challenge.md](coding-challenge.md).
- Each stage has one status for each player:
  - `completed`: the player has a passing submission for it.
  - `current`: the first stage, in reading order (level 1 stage 1, level 1
    stage 2, …, level 2 stage 1, …), that is not completed.
  - `locked`: every stage after `current`.
- `GET /api/levels` returns `{ levels: [{ …level, stages: [{ …stage,
  status }] }] }`, ordered by level then stage. Status is worked out from
  the session's user and is never taken from the client.
- **Saving progress is automatic.** When `POST /api/submissions` gets
  `isPassed: true` for a stage that is not locked, one transaction:
  1. writes the submission;
  2. records the stage as completed, at most once per stage per player;
  3. sets `User.currentLevelId` to the level of the new `current` stage.
- Writing a submission for a `completed` stage still succeeds (players can
  practise). It changes no progress.
- A submission for a `locked` stage returns 409 `STAGE_LOCKED` and writes
  nothing. An unknown `stageId` returns 404 `NOT_FOUND`.
- A failing submission (`isPassed: false`) is stored and changes no progress.
- The UI shows each level's three stages as a stepper. Completed stages show
  a check mark and "Completed". The current stage shows "Current" and opens
  its editor. Locked stages show a lock and "Locked". The state is also
  written out in text for screen readers, and the current step has
  `aria-current="step"`.
- A player can open a completed stage again to reread the story or practise.
  Locked stages cannot be opened.
- After a passing submission, the form announces "Stage complete — Stage
  M is unlocked." (or "Level complete — Level N is unlocked." after stage
  3). The stepper then moves on without a page reload, and focus stays on
  Submit.
- When every stage is completed, the home page says the story is finished
  and every stage is open for practice.
- The home page summary shows "Continue: Level N, Stage M — <stage title>",
  with a link that moves focus to that stage. This replaces the manual
  level picker (`ProgressForm`).

## Examples

| State / input | Behavior |
|---|---|
| New player, `GET /api/levels` | L1 S1 `current`; every other stage `locked` |
| Passing submit on L1 S1 | 201; L1 S1 `completed`, L1 S2 `current`; announced "Stage complete — Stage 2 is unlocked." |
| Passing submit on L1 S3 | L2 S1 `current`; `currentLevelId` = level 2; "Level complete — Level 2 is unlocked." |
| Same passing code on L1 S1 again | 201; progress unchanged; still one completion row |
| Failing submit on L1 S2 | 201, `isPassed: false`; L1 S2 stays `current` |
| `POST` with `stageId` of L3 S1 while on L1 S2 | 409 `STAGE_LOCKED`; nothing written |
| `POST` with `stageId: "nope"` | 404 `NOT_FOUND` |
| Two tabs pass L1 S1 at the same moment | both 201; one completion row (unique key) |
| Every stage completed | home page shows "Story complete"; every stage can be opened |

### Story arc (draft for review)

The traveler from level 1 has reached the walled city. To reach the
Library at its center they have to help the people they meet along the way.
Each level is one district, and each stage is one person's problem.

| Level | District | Python idea | Stage 1 | Stage 2 | Stage 3 |
|---|---|---|---|---|---|
| 1 | The City Gate | functions, strings | `greet(name)` → `"Hello, Ada!"` | `shout(word)` → `"OPEN!"` | `full_name(first, last)` |
| 2 | The Coin Counter | numbers, arithmetic | `add(a, b)` | `total_coins(gold, silver)` (gold = 10) | `share(coins, people)` → coins each, rounded down |
| 3 | Even Steps (the bridge) | `if` / booleans | `is_even(n)` | `is_safe(n)`: even and > 0 | `bigger(a, b)` |
| 4 | The Lantern Path | `for` loops, `range` | `count_up(n)` → `[1..n]` | `sum_to(n)` | `countdown(n)` → `[n..1]` |
| 5 | The Scribes' Hall | string methods, loops over text | `count_vowels(text)` | `reverse_word(word)` | `is_palindrome(word)` |
| 6 | The Market | lists | `total_price(prices)` | `cheapest(prices)` | `in_stock(items, item)` |
| 7 | The Map Room | dictionaries | `distance(map, place)` with a default of `-1` | `count_letters(word)` → dict | `closest(map)` → name of the smallest |
| 8 | The Library Vault | putting it together | `vault_digits(code)` → list of ints | `checksum(digits)` | `unlock(code)` → `True` when the checksum is even |

## Verify

- `pnpm test:integration`: `tests/integration/stages.test.ts` covers the
  unlock rule, an automatic completion, an idempotent re-pass, 409 on a
  locked stage, and the transaction (a failed completion write rolls back
  the submission).
- `pnpm test`: `apps/web/tests/stages.test.tsx` covers the stepper's text
  and `aria-current`, and the "Stage complete" announcement after a
  passing submit.
- `pnpm typecheck`, `pnpm build`.
- Browser drill: as a new user, pass L1 S1. The stepper moves to S2 without
  a reload. Refresh the page: S2 is still current. Sign out, sign in: the
  same.
- curl drill: post a passing submission for a locked stage and expect 409.

## Constraints & decisions

- Progress follows from `isPassed`, which the client reports
  ([ADR-0015](../../adr/0015-python-runner-pyodide.md) keeps that part of
  ADR-0012). A player can forge a pass to skip ahead. That only affects
  their own game, and nothing visible to other players depends on it.
- Completions are their own table (`StageCompletion`, unique per user and
  stage) rather than worked out from submissions. That makes "write the
  submission and the progress together" one transaction, and "has this
  player finished this stage?" one indexed lookup.
- Exactly three stages per level is a content rule checked by the seed, not
  a database constraint. That keeps a future four-stage level a content
  change.
- `User.currentLevelId` is kept and updated automatically, because the
  profile page reads it.
- The migration copies each level's existing `starterCode` and
  `challengeTests` onto a new stage 1, then drops those two columns from
  `Level`. Old submissions keep `levelId` and get `stageId = NULL`.

## Out of scope

- Grading, the editor and the language: see
  [coding-challenge.md](coding-challenge.md).
- Leaderboards, streaks and anything other players can see. These would
  reopen the forgery tradeoff in the ADR.
- Resetting progress from the UI.
- Writing or editing levels in the app: levels are seeded.

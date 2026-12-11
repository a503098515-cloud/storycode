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
  `StageCompletion` tables, `Submission.stageId`, `Submission.language`
  and `User.language`. It renames `Level.codingChallenge` to `concept` and
  drops the level's starter code and tests, which now belong to stages.
- `packages/db/prisma/schema.prisma`: `Stage`, `StageCompletion`
- `packages/domain/src/queries/stages.ts`: `listLevelsWithStages(userId)`
  and `stageStatuses` (the unlock rule)
- `packages/domain/src/queries/submission.ts`: `createSubmission` writes the
  completion in the same transaction
- `packages/domain/src/schemas/submission.ts`: `CreateSubmission` takes
  `stageId`
- `apps/web/app/api/levels/route.ts`: returns stages with each one's status
  for the signed-in player
- `apps/web/components/LevelList.tsx`: the "Continue: Level N, Stage M"
  summary, the stage stepper, and the editor for the open stage
- `apps/web/app/page.tsx` and `apps/web/app/levels/[levelId]/page.tsx`:
  render the language picker and `LevelList` (`ProgressForm` is removed)
- `apps/migrate/src/story.ts`: the story (8 levels × 3 stages, with intros,
  endings and tests); `apps/migrate/src/seed.ts` upserts it, levels by
  `order` and stages by level and `order`

## Behavior

- A **level** has exactly three **stages**, ordered 1–3. Each stage has its
  own title, story intro (`storyText`), story ending (`outroText`),
  challenge text and `challengeTests`. Starter code for each language is
  generated from the tests' signature; `starterCode` only holds overrides. The test shape and grading are described in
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
- Each level has its own page (see [levels.md](levels.md)); the home page
  shows the level that holds the player's current stage. After a passing
  submission the page stays on the same level, even when it finished the
  level, so the story ending stays in view; its "Go to" link then leads to
  the next level's page.
- The UI shows each level's three stages as a stepper. Completed stages show
  a check mark and "Completed". The current stage shows "Current" and opens
  its editor. Locked stages show a lock and "Locked". The state is also
  written out in text for screen readers, and the current step has
  `aria-current="step"`.
- A player can open a completed stage again to reread the story or practise.
  Locked stages cannot be opened.
- Once a stage is completed, its `outroText` appears under the form under
  the heading "The story continues": what the player's code changed in the
  story, ending on a hook into the next stage. A "Go to Level N, Stage M"
  button opens the next stage and moves focus to its heading.
- After a passing submission, the form announces "Stage complete — Stage
  M is unlocked." (or "Level complete — Level N is unlocked." after stage
  3). The stepper then moves on without a page reload, and focus stays on
  Submit.
- When every stage is completed, the home page says the story is finished
  and every stage is open for practice.
- The home page summary shows "Continue: Level N, Stage M — <stage title>",
  with a button that opens that stage and moves focus to its heading. This replaces the manual
  level picker (`ProgressForm`).

## Examples

| State / input | Behavior |
|---|---|
| Passing submit on L1 S1 in JavaScript | same as in Python: progress saved, submission has `language: "javascript"` |
| New player, `GET /api/levels` | L1 S1 `current`; every other stage `locked` |
| Passing submit on L1 S1 | 201; L1 S1 `completed`, L1 S2 `current`; announced "Stage complete — Stage 2 is unlocked." |
| Passing submit on L1 S3 | L2 S1 `current`; `currentLevelId` = level 2; "Level complete — Level 2 is unlocked." |
| Same passing code on L1 S1 again | 201; progress unchanged; still one completion row |
| Failing submit on L1 S2 | 201, `isPassed: false`; L1 S2 stays `current` |
| `POST` with `stageId` of L3 S1 while on L1 S2 | 409 `STAGE_LOCKED`; nothing written |
| `POST` with `stageId: "nope"` | 404 `NOT_FOUND` |
| Two tabs pass L1 S1 at the same moment | both 201; one completion row (unique key) |
| Every stage completed | home page shows "Story complete"; every stage can be opened |

### Story

**The hook.** Lumen is a city that runs on code: lanterns, bridges and
market scales all obey small spells written as functions. A creeping
silence called **the Hush** is erasing those spells one by one, and each
district goes dark when its last function goes missing. The player is a
new apprentice "codewright", summoned by a note slipped under the city
gate. Their guide is **Pip**, a talkative clockwork sparrow who knows
everyone and is scared of the dark. Their goal is the Library at the
center of the city, where the first spell was written.

**The mystery.** Each district hides a clue about who or what is causing
the Hush. In level 8 the player learns that the Hush is no villain: it's a
loop the city's first codewright left running in the Library's heart, and
it never stops. The final stage is breaking that loop.

**How each stage reads:**
- The intro (`storyText`) is at most three sentences. Someone the player
  can name needs something, and something is at stake if they don't get it.
- The function is a thing in the world (the guard's greeting, the bridge's
  safe-stone check), not an abstract exercise.
- The ending (`outroText`) shows what the code just fixed ("The lanterns
  flicker on, one by one…") and ends on a hook: a new problem, a clue or a
  line from Pip.
- Finishing a level ends a chapter: the district is restored, and the
  ending names the next district and why the player has to go there.

| Level | District · who you help | What has gone wrong | Idea | Stage 1 → 2 → 3 | Chapter ending (hook) |
|---|---|---|---|---|---|
| 1 | The City Gate · Bram, the gate guard | The gate's greeting spell is gone; it opens for no one | functions, strings | `greet(name)` → `shout(word)` → `full_name(first, last)` | Inside, the streets are already dimming. Pip finds a torn page signed with a spiral. |
| 2 | Coin Street · Mira, a shopkeeper | Shop scales have gone silent, and travelers can't pay for lantern oil | arithmetic | `add(a, b)` → `total_coins(gold, silver)` → `share(coins, people)` | Mira saw a cloaked figure crossing the river. The spiral again. |
| 3 | The Even Bridge · Old Tamsin, the bridge keeper | The safe stones forgot which numbers they are, and stepping on an odd one drops you in the river | `if`, booleans | `is_even(n)` → `is_safe(n)` → `bigger(a, b)` | Halfway across, Pip spots lanterns going out on the far bank, faster now. |
| 4 | The Lantern Path · twins Ash and Ember | The lamplighting loop broke; only the first lantern lights | loops | `count_up(n)` → `sum_to(n)` → `countdown(n)` | The last lantern lights a wall map. Someone has circled the Scribes' Hall. |
| 5 | The Scribes' Hall · Quill, a nervous scribe | The Hush is scrambling words; books read backwards | strings | `count_vowels(text)` → `reverse_word(word)` → `is_palindrome(word)` | A palindrome unlocks a hidden note: "The loop must never stop." Who wrote it? |
| 6 | The Night Market · Juno, the market boss | Price lists are muddled, and the market will close for good at dawn | lists | `total_price(prices)` → `cheapest(prices)` → `in_stock(items, item)` | Juno trades a map-room key for your help. "Whatever you find there, don't trust the spiral." |
| 7 | The Map Room · the cartographer Senna | The city's maps are fading, and the way to the Library is lost | dictionaries | `distance(map, place)` → `count_letters(word)` → `closest(map)` | The closest route is through the Library's sealed door. Pip goes quiet: it remembers who built it. |
| 8 | The Library Heart · Pip's maker, the first codewright (a portrait that speaks) | A loop left running for a hundred years is the Hush itself | putting it together | `vault_digits(code)` → `checksum(digits)` → `break_loop(steps, limit)` | The loop stops. Lumen lights up, district by district. Pip: "Same time tomorrow? I hear there's a second city." |

Function names are shown in Python style. JavaScript uses camelCase
(`isEven`, `fullName`).

## Verify

- `pnpm test:integration`: `tests/integration/stages.test.ts` covers the
  unlock rule, an automatic completion, the level unlock after stage 3, an
  idempotent re-pass, a race between two passes, 409 on a locked stage,
  404 on an unknown one, and one player's progress not leaking to another.
  `tests/integration/story.test.ts` checks that every seeded stage has a
  Python and a JavaScript solution that passes and starter code that fails.
- `pnpm test`: `apps/web/tests/stages.test.tsx` covers the stepper's text
  and `aria-current`, the story ending and "Go to" button after a passing
  submit with focus still on Submit, and the "Story complete" summary.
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
- The migration copies no content: the seed is the single source of the
  story. Because the seed upserts levels by `order`, existing level rows
  keep their ids, so `User.currentLevelId` and old submissions stay valid.
  Old submissions get `stageId = NULL` and `language = "javascript"`.
- Returning players start at Level 1, Stage 1. Before this change progress
  was a level picked by hand, not earned, so there is nothing to convert
  into completions.
- Deploying needs the migration and the seed run against the production
  database: see
  [release-level-content.md](../../runbooks/release-level-content.md).

## Out of scope

- Grading, the editor and the language: see
  [coding-challenge.md](coding-challenge.md).
- Leaderboards, streaks and anything other players can see. These would
  reopen the forgery tradeoff in the ADR.
- Resetting progress from the UI.
- Writing or editing levels in the app: levels are seeded.

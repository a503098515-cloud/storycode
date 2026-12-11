---
type: feature
---

# Signed-in users can browse the level catalog

## Why

Players need to see the story levels and their stages before they submit
code. The content is shared by every user; each stage's status is the
player's own.

## Where it lives

- `apps/web/app/api/levels/route.ts` — `GET /api/levels`
- `apps/web/app/api/levels/[levelId]/route.ts` — `GET /api/levels/:levelId`
- `packages/domain/src/schemas/level.ts` — `LevelIdParam` validation
- `packages/domain/src/queries/levels.ts` — `listLevels`, `getLevel`
- `packages/domain/src/queries/stages.ts` — `listLevelsWithStages`
- `apps/web/components/LevelList.tsx` — client component that renders one level
- `apps/web/app/page.tsx` — renders the level the player is up to on the home page
- `apps/web/app/levels/[levelId]/page.tsx` — renders an individual level route

## Behavior

- Both endpoints require a session. Signed out returns 401 `UNAUTHENTICATED`.
- No endpoint accepts `userId`. Level content is not user-scoped; stage status
  is worked out from the session.
- `GET /api/levels` returns `{ levels, language }`: levels ordered by `order`,
  each with its `concept` and its stages (with `status`), as described in
  [stages.md](stages.md), plus the player's saved language.
- `GET /api/levels/:levelId` returns `{ level }` (the level row, without stages).
- A `levelId` that is empty after trimming returns 400 `VALIDATION`.
- An unknown `levelId` returns 404 `NOT_FOUND`, never 403.
- Unexpected failures (such as the database being down) return 500 `INTERNAL`
  with a generic message. Raw errors are never sent to the client.
- The home page renders the level that holds the player's current stage
  (the last level once the story is complete). Each level also has its own
  `/levels/:levelId` page, showing that level's stages, story and editor
  (see [stages.md](stages.md)). A locked level's page shows its stepper and
  "Locked. Finish Level N to open this chapter." instead of the story.
- A previous-level arrow links to the preceding level's page. A next-level
  arrow appears once the next level is open, which follows from saved
  progress, so it is still there after a reload.

## UI states

`LevelList` calls `GET /api/levels`. State is one variable, `status`:
`"loading" | "ready" | "signedOut" | "error"`. "Empty" is computed
(`ready` and `levels.length === 0`), not stored.

```mermaid
stateDiagram-v2
  [*] --> loading
  loading --> ready: 200 with levels
  loading --> empty: 200 with empty list
  loading --> signedOut: 401
  loading --> error: 500
  loading --> error: network dies
  error --> loading: user clicks retry
  empty --> loading: user clicks reload
```

- `loading` shows a skeleton. `error` shows the API's message and a Retry button.
- `signedOut` shows a "Sign in again" link and no Retry, because a 401 does not fix itself.
- `empty` shows a message and a Reload button.

## Examples

| State / input                               | Behavior                             |
| ------------------------------------------- | ------------------------------------ |
| Signed in, `GET /api/levels`                | 200, `{ levels, language }` ordered by `order` |
| Signed out, `GET /api/levels`               | 401 `UNAUTHENTICATED`                |
| Signed in, `GET /api/levels/<existing id>`  | 200, `{ level }`                     |
| Signed in, `GET /api/levels/doesnotexist`   | 404 `NOT_FOUND`                      |
| Signed in, `GET /api/levels/%20` (blank id) | 400 `VALIDATION`                     |
| Database down, either endpoint              | 500 `INTERNAL`, generic message      |

## Verify

- `pnpm typecheck`
- `pnpm test:integration` (covers the domain queries)
- curl drill: signed out → 401; signed in → list and single level; unknown id → 404.
- UI drill: with `pnpm db:dev` and `pnpm dev:web` running, ride each arrow on the
  diagram: block or break the fetch (error, Retry), delete the `session` cookie
  (signedOut), stop the database (error), and return an empty list (empty, Reload).

## Constraints & decisions

- The list returns full rows, including story, challenge text and tests. There
  is no pagination, because the catalog is small.
- A 401 gets its own `signedOut` stop, because Retry would loop forever.
- The home page still loads levels on the server for its count, and `LevelList`
  fetches them again in the browser.
- The home page's own "No levels" message shows before `LevelList` mounts, so
  `LevelList`'s empty state is only reachable there in a race.

## Out of scope

- Submissions: see [submissions.md](../submissions/submissions.md).
- The code editor and running a level's tests: see [coding-challenge.md](coding-challenge.md).
- Stages, unlocking and saved progress: see [stages.md](stages.md).
- Creating or editing levels: levels are seeded, and there is no write API.

---
type: feature
---

# Signed-in users can browse the level catalog

## Why

Players need to see the story levels and their coding challenges before they
submit code. The catalog is read-only content shared by every user.

## Where it lives

- `apps/web/app/api/levels/route.ts` — `GET /api/levels`
- `apps/web/app/api/levels/[levelId]/route.ts` — `GET /api/levels/:levelId`
- `packages/db/prisma/migrations/0004_level_difficulty.sql` — stores each
  level's difficulty
- `packages/domain/src/schemas/level.ts` — `LevelIdParam` validation
- `packages/domain/src/queries/levels.ts` — level catalog and per-user access
- `apps/web/components/LevelList.tsx` — client component that renders one level
- `apps/web/app/page.tsx` — renders the first level on the home page
- `apps/web/app/levels/[levelId]/page.tsx` — renders an individual level route

## Behavior

- Both endpoints require a session. Signed out returns 401 `UNAUTHENTICATED`.
- No endpoint accepts `userId`. Level content is shared, while completion and
  lock status are derived from the signed-in user's passed submissions.
- `GET /api/levels` returns `{ currentLevelId, levels }`, ordered by `order`.
  Completed and current entries include challenge content; locked entries
  expose only their id, order, difficulty, and status. Every entry identifies
  its Easy, Medium, or Hard difficulty group.
- `GET /api/levels/:levelId` returns `{ level }` only for completed or current
  levels. A direct request for a locked level returns 404.
- A `levelId` that is empty after trimming returns 400 `VALIDATION`.
- An unknown `levelId` returns 404 `NOT_FOUND`, never 403.
- Unexpected failures (such as the database being down) return 500 `INTERNAL`
  with a generic message. Raw errors are never sent to the client.
- The home page resumes the signed-in user's saved accessible level, or the
  first unfinished level. Each accessible level has its own
  `/levels/:levelId` page.
- The level selector shows three difficulty controls. Selecting a difficulty
  displays only that difficulty's two level markers. Completed levels can
  be replayed, the current level can be selected, and locked levels show only
  a lock marker without their name or challenge content.
- The six-level demo groups two levels per difficulty: Easy (1–2), Medium
  (3–4), and Hard (5–6).
- Selecting an accessible level saves it to the user's progress. A passing
  submission on the current level unlocks the next unfinished level.
- Locked levels return 404 from direct page access, detail requests, progress
  updates, and submission requests.
- The level pages do not show stage locks or a stage-progress preview.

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
| Signed in, `GET /api/levels`                | 200, statuses are user-specific; locked content is omitted |
| Signed out, `GET /api/levels`               | 401 `UNAUTHENTICATED`                |
| Signed in, `GET /api/levels/<unlocked id>`  | 200, `{ level }`                     |
| Signed in, `GET /api/levels/<locked id>`    | 404 `NOT_FOUND`                      |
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

- Locked catalog entries omit challenge content so the client cannot reveal
  locked levels. The catalog is small and does not use pagination.
- A 401 gets its own `signedOut` stop, because Retry would loop forever.
- The home page still loads levels on the server for its count, and `LevelList`
  fetches them again in the browser.
- The home page's own "No levels" message shows before `LevelList` mounts, so
  `LevelList`'s empty state is only reachable there in a race.

## Out of scope

- Submissions: see [submissions.md](../submissions/submissions.md).
- The code editor and running a level's tests: see [coding-challenge.md](coding-challenge.md).
- Progress and the current level: see the specs in `progress/`.
- Creating or editing levels: levels are seeded, and there is no write API.

---
type: feature
---
# Saved progress

## Why
The signed-in user's selected current level remains available as saved profile data.

## Where it lives
- `apps/web/app/api/progress/`
- `packages/domain/src/queries/progress.ts`

## Behavior
The API derives the signed-in user, validates `currentLevelId`, confirms the level is unlocked for that user, and stores the value on that user's record. A successful write returns `201` and the saved progress. `GET /api/progress` returns the signed-in user's saved progress. Unknown or locked levels return `404`; unauthenticated requests return `401`.

Passing submissions determine completion. Completed levels remain selectable
for replay, the first incomplete level is current, and later incomplete levels
are locked. Passing the current level advances saved progress to the next
unfinished level.

## Examples

| State / input | Behavior |
|---|---|
| Submit an unlocked level id to `POST /api/progress` | The user's current level is saved. |
| Submit an unknown level id | The API returns `404` and leaves saved progress unchanged. |
| Submit a locked level id | The API returns `404` and leaves saved progress unchanged. |
| No signed-in user | The API returns `401`. |
| Successful save | The API returns `201` with the saved progress. |

## Verify
Run `pnpm test`, `pnpm typecheck`, and `pnpm build`. Submit an existing level id through the API and confirm `GET /api/progress` returns it. Submit an invalid level through the API and confirm it returns `404`.

## Constraints & decisions
- Progress is stored on the signed-in user's `currentLevelId`; the browser does not own the durable state.
- Completion and access status are derived from that user's passed submissions.
- Level difficulty is stored on each level and does not affect a user's
  per-level completion record.
- The API does not create levels.
- All progress queries derive identity from the session; clients never submit a user id.

## Out of scope
Completion rules, submission history, and level content remain covered by the existing web and submission behavior.
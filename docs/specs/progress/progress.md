---
type: feature
---
# The progress API reads and sets the player's current level

## Why
The player's current level is stored on the server so that it survives refreshes and other devices. Players no longer pick it by hand: a passing submission moves it (see [stages.md](../levels/stages.md)). This API remains for reading it and for tools.

## Where it lives
- `apps/web/app/api/progress/`
- `packages/domain/src/queries/progress.ts`

## Behavior
The API derives the signed-in user, validates `currentLevelId`, confirms the level exists, and stores the value on that user's record. A successful write returns `201` and the saved progress. `GET /api/progress` returns the signed-in user's saved progress. Missing or unknown resources return `404`; unauthenticated requests return `401`.

`currentLevelId` does not unlock anything. Which stages are open comes only from the player's completed stages, so setting it through this API cannot skip ahead.

## UI states

None. The home page has no progress form; it shows the "Continue" summary from [stages.md](../levels/stages.md).

## Examples

| State / input | Behavior |
|---|---|
| `POST` an existing level id | `201`; the user's current level is saved. |
| Submit an unknown level id | The API returns `404` and leaves saved progress unchanged. |
| No signed-in user | The API returns `401` and the page redirects to sign-in. |
| Passing submission on a stage | `currentLevelId` moves to the level of the next open stage (see stages.md). |

## Verify
Run `pnpm test`, `pnpm typecheck`, and `pnpm build`. `tests/integration/progress.test.ts` covers the queries. Submit an invalid level through the API and confirm it returns `404`.

## Constraints & decisions
- Progress is stored on the signed-in user's `currentLevelId`; the browser does not own the durable state.
- The manual level picker (`ProgressForm`) was removed when progress became automatic.
- All progress queries derive identity from the session; clients never submit a user id.

## Out of scope
Completion rules, submission history, and level content remain covered by the existing web and submission behavior.
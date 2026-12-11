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
The API derives the signed-in user, validates `currentLevelId`, confirms the level exists, and stores the value on that user's record. A successful write returns `201` and the saved progress. `GET /api/progress` returns the signed-in user's saved progress. Missing or unknown resources return `404`; unauthenticated requests return `401`. Level navigation is handled by the level pages and their test-gated next arrow, not by this saved-progress field.

## Examples

| State / input | Behavior |
|---|---|
| Submit an existing level id to `POST /api/progress` | The user's current level is saved. |
| Submit an unknown level id | The API returns `404` and leaves saved progress unchanged. |
| No signed-in user | The API returns `401`. |
| Successful save | The API returns `201` with the saved progress. |

## Verify
Run `pnpm test`, `pnpm typecheck`, and `pnpm build`. Submit an existing level id through the API and confirm `GET /api/progress` returns it. Submit an invalid level through the API and confirm it returns `404`.

## Constraints & decisions
- Progress is stored on the signed-in user's `currentLevelId`; the browser does not own the durable state.
- The API does not create levels.
- All progress queries derive identity from the session; clients never submit a user id.

## Out of scope
Completion rules, submission history, and level content remain covered by the existing web and submission behavior.
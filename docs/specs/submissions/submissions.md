---
type: feature
---
# Submissions API accepts code submissions and returns user submission history

## Why
Users need to submit their code solutions for coding levels and view their submission history to track their progress.

## Where it lives
- `packages/domain/src/schemas/submission.ts` — Zod validation schema (`CreateSubmission`) and TypeScript types.
- `packages/domain/src/queries/submission.ts` — User-scoped database query functions (`listSubmissions`, `createSubmission`, `getSubmissionById`). `createSubmission` also saves stage progress.
- `apps/web/app/api/submissions/route.ts` — API route handlers for `GET` (list) and `POST` (create).
- `apps/web/app/api/submissions/[submissionId]/route.ts` — API route handler for `GET` (single submission detail).

## Behavior
- `GET /api/submissions` returns all submissions created by the authenticated user.
- `POST /api/submissions` takes `{ stageId, language, codeSubmitted, isPassed }` and creates a submission for the authenticated user, linked to the stage and its level. It returns `201` with `{ submission, progress }`, where `progress` is `{ stageCompleted, levelCompleted, next }` and `next` is the next open stage (or `null` at the end of the story).
- A passing submission saves progress in the same transaction (see [stages.md](../levels/stages.md)). A submission for a locked stage returns `409 STAGE_LOCKED`; an unknown `stageId` returns `404 NOT_FOUND`. Neither writes anything.
- `GET /api/submissions/[submissionId]` returns a single submission if it belongs to the authenticated user.
- `isPassed` is stored as the client sends it. The web form sets it from the stage's challenge tests run in the browser (see [coding-challenge.md](../levels/coding-challenge.md) and ADR-0015); the API does not verify it.
- Requests without a valid session return `401 UNAUTHENTICATED`.
- Requests with invalid JSON or missing schema fields return `400 BAD_JSON` or `400 VALIDATION_ERROR`.
- Database operation failures are logged on the server and return `500 INTERNAL` with a generic message; internal error details are not sent to clients.
- Querying a submission owned by a different user returns `404 NOT_FOUND` to prevent resource existence disclosure (never `403`).

## Examples

| State / input | Behavior |
|---|---|
| Signed-out request (`GET /api/submissions`) | Returns `401 UNAUTHENTICATED` |
| Signed-in (`GET /api/submissions`) | Returns `200 OK` with user's submissions list |
| Signed-in (`POST /api/submissions` with valid payload) | Creates submission and returns `201 Created` with `progress` |
| Signed-in, `POST` for a locked stage | `409 STAGE_LOCKED`; nothing written |
| Signed-in, `POST` with an unknown `stageId` | `404 NOT_FOUND` |
| Signed-in (`POST /api/submissions` with `{}`) | Returns `400 VALIDATION_ERROR` |
| Signed-in (`POST /api/submissions` with invalid JSON) | Returns `400 BAD_JSON` |
| Signed-in request when a database operation fails | Logs the failure and returns `500 INTERNAL` without raw error details |
| Signed-in (`GET /api/submissions/[submissionId]` owned by another user) | Returns `404 NOT_FOUND` |

## Verify
- Run schema tests from root:
  `pnpm test`
- Manual drill with dev server running (`pnpm dev`):
  1. Unauthenticated check: `curl -s localhost:3000/api/submissions`
  2. User list check: `curl -s http://localhost:3000/api/submissions -b "session=user_123"`
  3. Stranger check: `curl -s http://localhost:3000/api/submissions/[submissionId] -H "Cookie: session=someone-else"` (must return `404`)

## Constraints & decisions
- Foreign resource access returns `404 NOT_FOUND` instead of `403 FORBIDDEN` to prevent revealing submission existence to unauthorized users.
- Submissions are write-once/read-only; updating or deleting existing submission records is intentionally prohibited.

## Out of scope
- Code execution and evaluation logic (handled by isolated submission runners outside this API).
- Pagination and query-string filtering on submission lists.

## UI states

The submission form (`SubmissionForm`) is specified with the code editor and
test runner in [coding-challenge.md](../levels/coding-challenge.md#ui-states).

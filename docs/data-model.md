# Data Model Specification: StoryCode

## The Problem
Staying committed to learning programming can be hard. That is why we are building a story-based game with coding challenges applicable to real world scenarios for engaged learning.

## Entities & Relationships

### 1. User
Represents a student/player in the system.
- `id`: Unique identifier (CUID)
- `name`: User's name
- `email`: User's unique email
- `currentLevelId`: ID of the level the user is currently on (moved automatically by passing submissions)
- `language`: chosen challenge language, `python` (default) or `javascript`

### 2. Level
A chapter of the story. Has three stages.
- `id`: Unique identifier (CUID)
- `title`: Level title
- `storyText`: Chapter introduction
- `concept`: The programming idea the chapter teaches
- `order`: Sequential order of the level

### 3. Stage
One coding challenge inside a level (see `docs/specs/levels/stages.md`).
- `id`, `levelId` (FK `Level`, cascade), `order` (1–3, unique per level)
- `title`, `storyText` (intro), `outroText` (shown after passing), `codingChallenge`
- `starterCode`: JSONB per-language overrides (nullable; generated from the signature otherwise)
- `challengeTests`: JSONB `{ functionName, signature, cases: [{ args, expected }] }` (see `docs/specs/levels/coding-challenge.md`)

### 4. StageCompletion
Saved progress: one row per user per completed stage.
- `id`, `userId` (FK `User`, cascade), `stageId` (FK `Stage`, cascade), unique on `(userId, stageId)`

### 5. Submission
Tracks player submissions for each stage.
- `id`: Unique identifier (CUID)
- `userId`: Foreign key referencing `User`
- `levelId`: Foreign key referencing `Level`
- `stageId`: Foreign key referencing `Stage` (nullable; `NULL` for submissions made before stages existed)
- `language`: language of the code (`python` or `javascript`)
- `codeSubmitted`: Source code submitted by the user
- `isPassed`: Boolean indicating pass/fail state

## Verification
- Validated Prisma Schema via `pnpm exec prisma validate`.
- Generated initial SQL DDL migration script at `packages/db/prisma/migrations/0001_init.sql`.
- `0002_level_challenge.sql` adds `Level.starterCode` and `Level.challengeTests`.
- `0004_level_stages.sql` adds `Stage`, `StageCompletion`, `Submission.stageId`, `Submission.language` and `User.language`, renames `Level.codingChallenge` to `concept`, and moves starter code and tests from levels to stages.
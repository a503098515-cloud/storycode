# The live site needs new tables or new level content

**Use when:** a merge to `main` adds a file under
`packages/db/prisma/migrations/` or changes `apps/migrate/src/story.ts`.
Vercel deploys the code but never touches the database, so the live site
breaks or shows old levels until this is done.
**Last drilled:** never against production. The same commands were
rehearsed on a local copy holding pre-0004 data: migrate, then seed, kept
every user, level id and old submission.

## Before you start

- You need the production `DATABASE_URL`: Vercel → the project → Settings →
  Environment Variables → `DATABASE_URL` (Production). It starts with
  `postgres://` or `postgresql://`. Check that you can see it **now**.
- ⚠ The URL contains the database password. Paste it only into your own
  terminal. Never into chat, GitHub, Discord or a committed file.
- A checkout of `main` at the merged commit, with `pnpm install` done.
- Blast radius: between the deploy going live and step 3 finishing, the
  level pages show an error. Keep that gap to a few minutes.

## Steps

1. Merge the PR. Watch Vercel until the new deployment is **Ready**.
2. In the repo, apply the migrations (PowerShell first, then bash):

   ```powershell
   $env:DATABASE_URL = "<url from Vercel>"; pnpm db:migrate
   ```

   ```bash
   DATABASE_URL="<url from Vercel>" pnpm db:migrate
   ```

   Expect `applied migration <file>` for each new file, then `done`.
   ⚠ This changes the live schema. There is no undo command.
3. In the **same terminal**, load the levels:

   ```bash
   pnpm db:seed
   ```

   Expect `seed: ensured 8 levels and 24 stages` (numbers match
   `story.ts`). The seed updates rows in place and is safe to run again.
4. Close the terminal, or clear the variable, so later commands don't hit
   production by accident:

   ```powershell
   Remove-Item Env:DATABASE_URL
   ```

## Verify it worked

- Open the live site, sign in, and check that the home page shows
  "Continue: Level 1, Stage 1" (or your saved place) and the language
  picker.
- Run Level 1, Stage 1's tests with the starter code: they fail and the
  summary is announced. Pass it: Stage 2 unlocks. Refresh: it is still
  unlocked.
- Run `pnpm db:migrate` again with the same URL: every file says
  `already applied — skipping`.

## If this didn't work

- `Could not reach …`: the URL is wrong or not the direct connection
  string. Recopy it from Vercel. Nothing was changed.
- A migration fails with an SQL error: **stop**. Do not run it again and do
  not edit the migration. Migrations run one statement at a time, so the
  database may be half changed. Roll the Vercel deployment back to the
  previous one (Deployments → previous → Promote) and get help with the
  error message.
- The seed fails: the schema is migrated but levels are missing. Fix the
  cause (usually a stale checkout: pull `main`) and run step 3 again.

## Related

- [docs/specs/levels/stages.md](../specs/levels/stages.md): stages and
  saved progress
- [docs/specs/deploy.md](../specs/deploy.md): how the app ships

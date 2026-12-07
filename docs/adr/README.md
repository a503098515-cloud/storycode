# Architecture Decision Records

Every ADR captures one decision: context, chosen option, and known tradeoffs.
ADRs are immutable once accepted — to change a decision, write a new ADR
that supersedes the old one.

## Index

| # | Title | Status |
|---|---|---|
| 0001 | [Monorepo with pnpm workspaces + Turborepo](0001-monorepo-turbo.md) | Accepted |
| 0002 | [Subagent permission model — granular bash allowlist](0002-subagent-permission-model.md) | Accepted |
| 0003 | [Dev identity stub with env-flagged production guard](0003-dev-identity-stub.md) | Accepted |
| 0004 | [Prisma as ORM](0004-prisma-orm.md) | Accepted |
| 0005 | [PGlite for tests, three-door client](0005-pglite-tests.md) | Accepted |
| 0006 | [Bytes in blob storage, name in DB](0006-blob-storage.md) | Accepted |
| 0007 | [Postgres LISTEN/NOTIFY for live SSE](0007-pg-notify-sse.md) | Accepted |
| 0008 | [Azurite seam for local Azure dev](0008-azurite-seam.md) | Accepted |
| 0009 | [Validation + queries live in a web-only domain package](0009-domain-web-only.md) | Accepted |
| 0010 | [Reviewer-agent lifecycle and authority](0010-reviewer-agent-lifecycle.md) | Accepted |
| 0011 | [Ideation pipeline + @research subagent](0011-ideation-pipeline.md) | Accepted |
| 0012 | [Username/password authentication](0012-username-password-auth.md) | Accepted |
| 0013 | [Challenge code runs in the browser, in a Web Worker](0012-client-side-challenge-runner.md) | Accepted |
| 0015 | [Python challenges run with Pyodide in a Web Worker, next to JavaScript](0015-python-runner-pyodide.md) | Proposed |
| 0016 | [C, C++ and Java run on a self-hosted Piston sandbox, behind the web app](0016-server-code-runner.md) | Proposed |

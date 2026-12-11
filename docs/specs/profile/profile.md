---
type: feature
---
# Signed-in user profile

## Why
Signed-in users need a clear view of their account identity and the methods available to sign in.

## Where it lives
- `apps/web/app/profile/page.tsx`
- `apps/web/components/profile.tsx`
- `packages/domain/src/queries/users.ts`
- `packages/auth/`

## Behavior
- The Profile page gets identity from the server-side session and loads only that user's profile.
- Signed-out visitors and sessions whose user no longer exists are redirected to `/login`.
- The profile shows the user's name, available username and email, and available sign-in methods: username/password, Google, and/or GitHub.
- When the user's profile email is absent, the profile uses an email from one of that user's OAuth accounts when available.
- The current level remains visible. Internal user IDs and unavailable optional details are not displayed.

## Examples

| State / input | Behavior |
|---|---|
| Signed-in user with a username and password | Profile shows the name, username, and username/password sign-in method. |
| Signed-in user with Google and an OAuth email but no profile email | Profile shows Google and the OAuth email. |
| Signed-in user with no optional email or username | Profile omits those fields and still shows the available sign-in method. |
| Signed-out visitor opens Profile | Visitor is redirected to `/login`. |

## Verify
- Run `pnpm test`, `pnpm typecheck`, and `pnpm build`.
- Manually open Profile using credential and OAuth accounts and verify the displayed methods/details match the signed-in account.
- Open Profile while signed out and verify redirection to `/login`.

## Constraints & decisions
- The page uses the authenticated server session; it does not accept a client-selected user ID.
- OAuth account emails are used only as a display fallback and do not link accounts.
- Profile editing and account-method linking or unlinking are not provided.

## Out of scope
- Account creation and password validation are defined by [auth.md](../auth.md) and [account-details-and-signup.md](./account-details-and-signup.md).
- Profile editing, account deletion, and data export are not provided.

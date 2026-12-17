---
type: feature
---

# Players can use readable text and success audio

## Why

Players can choose a typeface that is easier to distinguish and receive
optional audio feedback when a coding challenge is solved.

## Where it lives

- `apps/web/components/AppearanceSettings.tsx` — readable font and sound controls
- `apps/web/lib/preferences.ts` — browser-local preference storage
- `apps/web/lib/chime.ts` — optional Web Audio success sound
- `apps/web/components/SubmissionForm.tsx` — success feedback after tests run
- `apps/web/app/layout.tsx` and `apps/web/app/globals.css` — font loading and application
- `apps/web/tests/display-preferences.test.tsx` — settings and sound behavior
- `apps/web/tests/image-alt.test.tsx` — image alternative-text check

## Behavior

- The Appearance menu provides a Readable font option. It is off by default
  and switches page text to Atkinson Hyperlegible without changing the code
  editor's font.
- The selected readable font is stored in this browser and applied before the
  first page paint. If storage is unavailable, the selection still applies
  until the page is closed.
- The Appearance menu provides a Success sound option, on by default. When
  enabled, a short chime plays after every challenge test passes, whether the
  player uses Run tests or Submit Solution.
- The sound never replaces the existing visible and screen-reader test result.
  Partial failures remain silent. If Web Audio is unavailable, the text result
  still appears normally.
- Every `<img>` and Next.js `<Image>` in app source has an `alt` attribute.
  Decorative images may use an empty value. A test fails when an image has no
  `alt` attribute.

## Examples

| State / input | Behavior |
|---|---|
| Enable Readable font | Page text uses Atkinson Hyperlegible; code keeps its editor font |
| Reload with Readable font enabled | The saved font is active before the page is displayed |
| All challenge tests pass with Success sound enabled | A brief chime plays alongside the text result |
| Some tests fail | The text result appears and no chime plays |
| Disable Success sound | Passing tests still announce their result, without a chime |
| An image uses `alt=""` | The image-alt check passes for a decorative image |
| An image has no `alt` attribute | The image-alt check fails |

## Verify

- `pnpm test`
- `pnpm typecheck`
- `pnpm build`
- In the Appearance menu, toggle Readable font and Success sound using the
  keyboard; verify their values persist after reload.
- Run a challenge with all tests passing and then with a failing case. Confirm
  the chime only plays for a passing run and that text announcements remain.

## Constraints & decisions

- Preferences are browser-local and do not require a signed-in user or server
  request.
- The success sound uses Web Audio and no downloaded audio file.
- Browser support for audio is optional; the text result is the reliable
  feedback path.
- The image check covers app `.tsx` and `.jsx` source, not files under
  `public/` or test fixtures.

## Out of scope

- Synchronizing display preferences across devices or accounts.
- Changing the challenge test result or progress behavior; see
  [coding-challenge.md](../levels/coding-challenge.md).

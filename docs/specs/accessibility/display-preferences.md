---
type: feature
---

# Players can switch to a readable font and turn the success chime on or off, and every image has a text alternative

## Why

The storybook serif (Fraunces) suits the theme but is harder to read for
people with low vision or dyslexia. They need a plainer font without losing
anything else. A short chime when every test passes gives a quick reward
that does not depend on seeing the screen. Some players need it off, for
example when they use a screen reader or are in a quiet room. Images need
text alternatives so screen-reader users get the same story.

## Where it lives

- `apps/web/components/DisplaySettings.tsx`: the **Readable font** and
  **Sound effects** switches, in a "Display settings" bar at the top of
  every page (including the login page), rendered by the root layout
- `apps/web/lib/preferences.ts`: reads and writes the two preferences in
  `localStorage`, and keeps the `<html>` attributes in step with them
- `apps/web/lib/chime.ts`: `playSuccessChime()`, made with the Web Audio
  API, so there is no audio file
- `apps/web/app/layout.tsx`: loads Atkinson Hyperlegible next to Fraunces.
  An inline script applies the saved font before the first paint.
- `apps/web/app/globals.css`: `html[data-font="readable"]` switches the font
- `apps/web/components/SubmissionForm.tsx`: plays the chime after a passing
  run or submission
- `apps/web/tests/display-preferences.test.tsx` and
  `apps/web/tests/image-alt.test.tsx`

## Behavior

### Readable font

- **Readable font** is a switch (`<button role="switch" aria-checked>`).
  Its accessible name is "Readable font". It is off by default. It also
  shows "On" / "Off" as text, so the state does not rely on color.
- When it is on, the whole app, story text included, uses Atkinson
  Hyperlegible, a sans-serif font designed for low-vision readers, in place
  of Fraunces. The code editor keeps its monospace font either way. Font
  size and layout do not change.
- The choice is saved in this browser (`localStorage`
  `storycode.readableFont`) and applied before the first paint on every
  page. Reloading never flashes the other font.
- The switch works with a mouse, with Tab then Space or Enter, and is read
  as "Readable font, switch, on/off".

### Success chime

- **Sound effects** is a switch with the accessible name "Sound effects".
  It is **on** by default and saved in this browser (`localStorage`
  `storycode.soundEffects`).
- When it is on, a short two-note chime (under half a second, at moderate
  volume) plays when:
  - Run tests finishes with every case passing, or
  - a submission is saved with `isPassed: true`. Submit runs the tests
    first, but the chime plays once, after the save.
- It never plays for a partial pass, a failure, an error or a timeout.
- The chime always comes with the existing text announcement ("3 of 3 tests
  passed." / "Submitted — every test passed!"). It never replaces it, so a
  player with sound off, or who cannot hear, gets the same information.
- If the browser blocks audio or has no Web Audio support, nothing plays
  and nothing breaks. No error is shown.

### Images

- Every `<img>` and Next.js `<Image>` has an `alt` attribute.
  - An image that carries meaning describes it: the login page's forest
    image is "Sunlight filtering through a storybook forest".
  - A purely decorative image has `alt=""`, so screen readers skip it.
  - Inline SVG icons have `aria-hidden="true"` when text next to them
    already says the same thing.
- A unit test fails the build when an image in `apps/web` has no `alt`.

## Examples

| State / input | Behavior |
|---|---|
| First visit | Fraunces font; sound on; both switches read their state |
| Turn on Readable font, reload | Atkinson Hyperlegible from the first paint; switch reads "on" |
| Sound on, run tests, 3/3 pass | chime plays; "3 of 3 tests passed." announced |
| Sound on, run tests, 2/3 pass | no chime; "2 of 3 tests passed." announced |
| Sound off, 3/3 pass | no chime; announcement unchanged |
| `localStorage` blocked (private mode) | both switches still work for this page view; defaults on next load |
| New `<Image src=… />` added without `alt` | `pnpm test` fails, naming the file |

## Verify

- `pnpm test`: `display-preferences.test.tsx` finds each switch by role and
  name, toggles it, and checks `aria-checked`, the `<html data-font>`
  attribute, the saved value, the before-paint script and blocked storage.
  With a stand-in for Web Audio, it checks that the chime plays on a full
  pass, once per passing submission, and not on a partial pass, with sound
  off, or without Web Audio. `image-alt.test.tsx` scans `apps/web` for
  images without `alt`, and checks that the scan catches one.
- `pnpm typecheck`, `pnpm build`.
- Keyboard drill: Tab to each switch from the top of the page and press
  Space. The state changes, and focus stays on the switch. (On the login
  page the username box has focus first; Shift+Tab reaches the switches.)
- Screen-reader drill (NVDA or VoiceOver): each switch is read with its
  name, role and state. A passing run is still announced in text with sound
  off.
- Listen drill: with sound on, pass level 1 and hear the chime once. Turn
  sound off and pass again: silence.

## Constraints & decisions

- The preferences live in `localStorage`, not the database. They belong to
  a device (a shared school computer might want a different setting), they
  work before sign-in, and they need no migration.
- The readable font is Atkinson Hyperlegible (Braille Institute, SIL Open
  Font License), loaded through `next/font/google`, which the app already
  uses. That adds no npm dependency.
- The chime is generated with Web Audio, which needs no asset and no
  dependency, and only ever plays right after the player pressed a button
  (browsers block autoplay otherwise).
- The chime is on by default because it is part of the reward and is
  paired with text. It is one switch away, and it never plays without a
  player action.
- A font switch doesn't change anything for screen readers themselves,
  because they read text, not fonts. It is for people who read the screen.
  It is labelled "Readable font", not "screen reader mode".
- The alt-text check is a source scan, not a linter, because the repo has
  no ESLint setup. It looks for `<img` and `<Image` tags without `alt=`.

## Out of scope

- Live-region announcements and focus while tests run: see
  [coding-challenge.md](../levels/coding-challenge.md).
- Saving preferences to the account across devices.
- Font size, line spacing, high-contrast and reduced-motion settings. They
  do not exist yet.

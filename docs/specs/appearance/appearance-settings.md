---
type: feature
---

# Players can adjust the site's appearance

## Why

Players need readable text and comfortable colors while browsing lessons,
writing code, and using account pages.

## Where it lives

- `apps/web/components/AppearanceSettings.tsx` — global theme, font, and accessibility controls
- `apps/web/app/layout.tsx` — settings placement and pre-render preference restore
- `apps/web/app/globals.css` — light and dark color palettes
- `apps/web/components/CodeEditor.tsx` — editor typography and theme

## Behavior

- The Appearance menu is on the right side of each page's top bar, including
  sign-in and profile pages.
- The color theme is Light or Dark. Light is the default. Changing the theme
  updates the site's shared color tokens and the code editor.
- Font size is Small (14px), Medium (16px), or Large (18px). Medium is the
  default; the selected size applies to site text and the code editor.
- Readable font can be enabled independently of font size. It uses Atkinson
  Hyperlegible for page text; code remains in its editor font. It is off by
  default and restored before the page is displayed.
- Line spacing is Compact (1.35), Standard (1.5), or Relaxed (1.8). Standard is
  the default; the selected spacing applies to site text, test results, and the
  code editor.
- High contrast can be toggled independently of the Light or Dark theme. It
  strengthens text and border contrast and adds a more visible keyboard focus
  outline.
- Theme, font-size, readable-font, line-spacing, and high-contrast choices are
  saved in this browser and restored before the page is displayed. The
  settings do not require a signed-in user.
- If browser storage is unavailable, the controls still apply changes until
  the page is closed. Invalid stored values fall back to the defaults.
- Changing appearance does not change the player's selected challenge
  language or saved solution code.

## Examples

| State / input | Behavior |
|---|---|
| Select Dark | Page surfaces, text, controls, and code editor switch to the dark palette |
| Select Small | Site and editor text use a 14px root font size |
| Select Large | Site and editor text use an 18px root font size |
| Enable Readable font | Page text uses Atkinson Hyperlegible; code keeps its editor font |
| Select Relaxed | Site text and code lines use a 1.8 line-height |
| Enable High contrast in Light or Dark | Text, borders, and keyboard focus become more distinct |
| Reload after selecting Dark and Large | Both preferences are restored |
| Reload after selecting Relaxed | Relaxed line spacing is restored |
| Reload with High contrast enabled | High contrast is restored |
| Stored font size is not Small, Medium, or Large | Medium is used |
| Browser storage throws | Changes still apply for the current page |

## Verify

- `pnpm typecheck`
- `pnpm build`
- Appearance drill: on the home, challenge, profile, and sign-in pages, choose
  Dark, each font size, and each line-spacing option; verify page text and
  colors update. Toggle High contrast in both themes and verify stronger text,
  borders, and focus indicators. On the challenge page, verify the code editor
  and test results update too.
- Reload and verify the selected theme, size, and line spacing persist. Use the
  controls with the keyboard and confirm their labels and current values are
  announced.
- Enable Readable font and reload; verify it is active before the page appears.
- Disable browser storage and verify theme and size changes still apply until
  navigation or reload.

## Constraints & decisions

- Preferences are browser-local rather than account data, so they do not
  require a server request and are not synchronized across devices.
- Only Light and Dark themes are offered; the existing light palette remains
  the default.
- Font sizes use three named choices to keep the layout within a predictable
  range.

## Out of scope

- Synchronizing appearance preferences across devices or accounts.
- Additional color themes or per-page appearance settings.
- Challenge editing and execution behavior: see
  [coding-challenge.md](../levels/coding-challenge.md).

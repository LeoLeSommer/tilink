# Design quality

Visual quality gate for UI changes in tilink. It applies to every agent and
human touching the UI: a green Definition of Done proves the code builds and
renders, not that the rendered screen is usable.

## Visual contract

Copy this template into any UI ticket (GitHub issue or kanban card) before work
starts and fill it in. Write "unchanged" where the current behaviour stays.

```markdown
## Visual contract

- Grid: <rows> × <columns>, <items per page> for each card size (<size name>)
- Tiles: <aspect ratio>; hierarchy <title / price / meta>; long titles clamped to <N lines>
- Controls: <placement>; hit areas <px>; pagination/action band reserved <px>
- Images: loaded <…>; missing <…>; broken <…>
- States: <empty visitor / empty owner / 1 / many / max / selected / new draft / invalid / sold out / reduced motion>
- Copy: editor <…>; visitor <…>
- Cancel / Escape: <path>
```

What each field must answer:

- **Grid** — rows × columns and items per page for every card size. Dense
  widgets state their grid table here; layout-helper tests cover it.
- **Tiles** — aspect ratio and text hierarchy: what is primary (price for a
  product), what is secondary, how many lines a long title is clamped to.
- **Controls** — where arrows, dots, pagination and actions sit, their hit
  areas, and the space the band reserves.
- **Images** — the designed loaded, missing and broken states.
- **States** — at least: empty as a visitor, empty as the editing owner, 1 item,
  many items, max items, selected, new draft, invalid, sold out, reduced motion.
- **Copy** — editor wording versus visitor wording.
- **Cancel / Escape** — how a draft is cancelled or discarded without data
  loss.

## Always-on checklist

One rule per line, with the failure it prevents. Every UI change is checked
against all of them.

- **Grid matches the card size name.** A square widget renders square tiles;
  dense widgets state their grid table in the ticket and cover it with
  layout-helper tests. Never ship squeezed portrait slivers when square tiles
  fit. Reason: tile geometry is layout logic and belongs in tests, not in a
  visual guess.
- **Controls are never painted over content.** Pagination and action bands own
  reserved space so the last row keeps its captions. Reason: an overlay hides
  content exactly at the page boundary where users need it.
- **Visible desktop controls.** Arrows or an equivalent control; hidden-scrollbar
  snap is not navigation. Dots are secondary and have at least a 24px hit area.
  Reuse the app `Button` sizes (`icon-sm` 28px, `icon` 32px), no raw 10px
  buttons. Reason: discoverable controls with real hit areas work for mouse,
  touch and keyboard alike.
- **Designed image states.** Images have designed loaded, missing and broken
  states. Use `alt=""` when an adjacent caption repeats the title; a broken
  image falls back via `onError` (never huge alt text or a broken glyph). A grid
  of generic placeholder icons is not an acceptable normal no-photo state.
  Reason: broken media is common and must look intentional, not like a bug.
- **Tile hierarchy.** Price is primary product information, not smaller or faded
  than the title. Clamp long titles. Avoid a card inside `theme-card`. Reason:
  hierarchy tells a shopper what matters and keeps long strings from breaking
  the layout.
- **One icon = one action.** Toggles show a visible label or icon+tooltip and a
  pressed state readable without colour. Destructive actions are marked and
  keyboard reachable. Reason: icon-only ambiguous toggles make users guess and
  exclude keyboard users.
- **Validate late.** Never show red on a pristine empty draft. Every inline
  field has a cancel/Escape path. Never silently discard a typed draft. Reason:
  errors on untouched fields read as failure before the user has done anything,
  and lost drafts burn trust.
- **Empty-state copy differs for visitor and editing owner.** No editor call to
  action is shown to visitors. Reason: visitors cannot act on editor controls
  and the mismatch looks broken.
- **Dialog and overlay anatomy follows `GalleryOverlay`.** Primary content lives
  in the scroll area; add/new actions sit in flow or footer — not a fixed 160px
  square eating half a 390px dialog. No dialog height jump on selection. Obvious
  close/Done. Avoid a double `shadow-lg` card inside a dialog. Reason: fixed
  blocks and height jumps push primary content out of reach on small screens.
- **Edit fields and media picking.** Edit fields have a visible `focus-visible`
  ring and enough width for a 120-character title. Image picking uses `pickFile`
  + `saveMedia` + `ImageCropDialog` with a touch-visible affordance. Reason:
  focus and touch are the only way some users can find the field or replace the
  image.
- **Token-only colours, both locales, reduced motion.** No hardcoded hex and no
  `text-white` on token-driven surfaces; update both locales; respect
  `prefers-reduced-motion`. Reason: hardcoded colours break themes, a single
  locale ships untranslated strings, and motion ignores accessibility settings.
- **Tests for layout and visible states.** Pure helper unit tests for layout and
  validation, plus `renderToStaticMarkup` assertions for visible states. Vitest
  runs in Node with no jsdom or Testing Library. Reason: markup snapshots catch
  regressions cheaply — but they are not a substitute for the visual QA loop.

## Accessibility contract

Target: WCAG 2.2 AA. Every UI change is also checked against these rules.

- **Keyboard**: every action is reachable and operable with a keyboard alone.
  Drag-and-drop has a keyboard alternative (the page-order controls in the
  settings panel). No pointer-only gesture. Focus order follows the visual
  order.
- **Focus**: every interactive control shows a visible `focus-visible` ring.
  Dialogs and overlays trap focus, close on Escape and restore focus to their
  trigger. Never leave `outline-none` without a replacement ring.
- **Semantics**: one `h1` per page, logical heading levels, `<main id="main-content">`
  with a skip link, labelled landmarks, labelled icon buttons, `aria-current` /
  `aria-pressed` for state, `aria-live` for async feedback (saves, moves,
  errors).
- **Forms**: errors are tied to their field with `aria-describedby` and
  `role="alert"`, and focus moves to the first invalid field.
- **Contrast and type**: text pairs meet 4.5:1 (`themeTokens.test.ts` covers
  every theme, mode and tint). Text is at least 12px (0.75rem), sizes use rem
  so the in-app text-size preference scales them, and layouts survive 200% zoom
  and 320px reflow.
- **Targets**: hit areas are at least 24×24 CSS px; primary mobile controls are
  44px.
- **Motion**: honour `prefers-reduced-motion` and the in-app motion preference.
  Animations are `motion-safe:` gated, smooth scrolling is disabled, and
  auto-dismissing notices pause on hover/focus and last at least 5 seconds.
- **Media**: images accept an author-provided alt text (fallback to a generic
  label for galleries), uploaded videos can carry WebVTT subtitles, and moving
  media has a visible pause control. Decorative canvases/videos stay `aria-hidden`.
- **Preferences**: the Accessibility dialog (text size, high contrast, reduced
  motion) is available on app pages and from the landing navigation; settings
  persist per device in `localStorage["tilink:a11y"]` and apply before first
  paint.

## Visual QA loop

Run after the PR preview is up, before marking the PR ready for review.

1. Open the preview URL from the PR in a real browser (headless or headed; a
   device/emulator is fine too). The gate is the rendered result, not a
   particular tool.
2. When editor or private surfaces are involved, sign in with the preview's
   `DEV_LOGIN_EMAIL` shortcut. Never guess credentials.
3. Capture mobile **390×844** and desktop **1280×900** screenshots of every
   affected state and surface listed in the Visual contract.
4. Inspect the images. Look at pixels, spacing, overlaps and legibility — not
   the DOM or logs.
5. Fix every finding, push, wait for the updated preview and re-capture.
6. Attach the key captures to the PR (and kanban card or issue when relevant)
   and report: viewports, states covered, fixes made, and anything reviewed only
   by reading code.
7. Run the accessibility pass: complete the edited flow with the keyboard only,
   check focus visibility, test VoiceOver, 200% zoom, the Accessibility dialog
   (large text, high contrast, reduced motion) and `prefers-reduced-motion`.
8. Never claim visual verification from SSR markup tests: `renderToStaticMarkup`
   assertions cover markup, not rendered pixels. Axe scans (`axe-core` in
   jsdom) catch markup/ARIA regressions but not layout contrast.

## Defect vs taste

Classify every visual finding before reporting it:

- **Blocker** — unusable or unreadable: content covered, controls unreachable,
  overflow or a layout that breaks the task. Cannot ship.
- **Major** — clearly wrong or misleading: broken image state, primary
  information faded below the title, wrong grid geometry. Must be fixed before
  merge.
- **Minor** — small polish with a measurable consequence (hit area below the
  minimum, inconsistent spacing, missing pressed state). Fix when in scope, else
  file it.

Every defect states a measurable consequence and a concrete fix ("the pagination
pill covers the caption row at 390px; reserve 44px in the grid padding"). Do not
present a preference as a bug — taste suggestions go in a separate list and do
not block the PR.

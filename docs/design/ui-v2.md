# UI v2 preview

UI v2 brings the vision demo's visual language to the existing web app. It
does not add backend features, change session ownership, or replace the
default interface. The product exceptions are in
[Preview: UI v2](../app-spec.md#preview-ui-v2).

## Shared contracts

- **Opt-in:** `uiV2` is an off-by-default entry in `previewFeatureCatalogue`.
  It uses the synced `previewFeatures` preference and needs no hub flag.
  Read it with `usePreviewFeature('uiV2')`.
- **Scope:** `data-ui="v2"` is present on both `.app-shell` and `<html>` only
  while the preview is active. The root marker also covers portals. Put new
  component styles in the slice stylesheet under `:root[data-ui="v2"]`.
  Component files, when needed, live in `src/ui/v2/components/`.
- **Cascade:** keep `src/index.css` unlayered and unchanged. Import it
  before the token and v2 sheets in `src/main.tsx`. The initial layer
  trial did not meet the unchanged-baseline criterion; scoped specificity
  avoids changing how legacy styles compete with other stylesheets.
- **Tokens:** edit `src/ui/tokens/tokens.json` and run
  `pnpm exec tsx scripts/build-ui-tokens.ts`. Commit the generated
  `tokens.css`; the sync test checks the output. Keep the existing color
  names, Graphite and Light palettes, all six accents, and Mona Sans.
  The additive scales are `--space-1` through `--space-8`,
  `--radius-xs/sm/md/lg/pill`, `--font-size-*` in rem, `--line-height-*`,
  `--font-weight-*`, `--duration-fast/base`, `--ease-standard`,
  `--elevation-1/2/3`, `--target-min`, and `--app-safe-area-*`.
  Native hosts can override the safe-area variables rather than rewriting
  layout rules. Keep the shell's installed iOS top-inset fallback; do not
  add new browser storage or detect standalone mode directly in a v2 component.
- **Interaction:** use `--target-min` (32 px fine, 44 px coarse). Phone
  layout ends at 960 px. Keep focus visible, honor reduced motion and
  reduced transparency, and label state in words or accessible names.
  New motion is limited to transform and opacity at 120 or 160 ms;
  never animate streaming text. Text contrast is at least 4.5:1, and
  non-text and focus contrast is at least 3:1.
- **Evidence:** capture synthetic `v2-<surface>[-<state>]` scenes at desktop,
  foldable, and phone sizes. `v2-baseline` and its Light variant exercise
  the flag and token loading and lock just the Sessions navigation, not
  the adjacent transcript or composer. Verify new color pairings across both
  appearances and all six accents. Do not refresh an existing baseline
  to accommodate v2, except the foundation's three Preview features
  captures that show the new switch.

## Slice ownership

Conversation deliberately uses wider text and activity rows than the demo's
78-character measure. User bubbles put the sender and time inline without a
separate avatar or header. Streaming stays static. The permission card and
receipt use only real request data and the confirmed option; the app does not
invent a command, folder, expiry, or approval timestamp.

`src/ui/v2/index.css` registers these sheets in order:

| Sheet | Scope |
| --- | --- |
| `base.css` | Shared preview defaults |
| `shell.css` | Desktop rail and phone navigation |
| `sessions.css` | Sessions list and session header |
| `dialogs.css` | Dialogs, sheets, and controls |
| `conversation.css` | Transcript messages, activity, and approvals |
| `composer.css` | Message box, queue, and status line |
| `oracle.css` | Oracle panel and still face |
| `settings.css` | Settings as a page, with today's groups |

Keep transcript windowing, memoized rows, handler identity, and current
send, queue, permission, and approval behavior. Exclude hold-to-talk,
tabbed session work, settings regrouping, persona customization, and
native application work. UI v2 adds no server routes, files, or settings
keys beyond the existing preview map entry.

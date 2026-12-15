# Developing Agentic Remote

```bash
pnpm install
pnpm dev
```

The development server uses Vite plus Fastify. Run the complete checks with:

```bash
pnpm check
```

`pnpm test` runs every test file once. The `fast` files run in parallel on half
the cores (`AGENTIC_REMOTE_TEST_WORKERS=N` sets the worker count, `1` runs them
serially); the real-tmux files always run one at a time. Named Vitest projects
run a subset:

- `pnpm test:fast` runs every file that needs no tmux, Copilot, or Claude on
  the host. Fast workers use Python 3 and Linux Landlock ABI 2+ (x86-64 or ARM64)
  to deny execution of host tmux, including from descendant shells. They
  fail closed if confinement is unavailable. They also discard inherited
  `TMUX` and `TMUX_PANE`, use a private `TMUX_TMPDIR`, and fail if it is
  touched. An `env -i` or explicit `-S` can bypass the socket environment,
  but not the inherited execution restriction.
- `pnpm test:quick` runs the part of `fast` that fits the advisory hosted
  check's one-minute budget; files measured as slow are listed in `slowTests`
  in `vite.config.ts`.
- `pnpm test:canary` runs the quick real-tmux send and readiness subset,
  including the send matrix, in about a minute.

The remaining real-tmux files form the `tmux` project. A new test file that
needs tmux must be added to `canaryTests` or `tmuxTests` in `vite.config.ts`.

Changes land through pull requests that pass the full merge gate,
`bin/agentic-remote-gate`; see [Deployment and promotion](deployment-promotion.md#merge-gate).

## UI locks and screenshots

- UI locks protect today's conversation, busy queue, session list, settings, setup dialogs, computers, Oracle, and the workspace overview at desktop, foldable, and phone sizes.
- Run `pnpm test:ui-locks` (Chromium only); it builds and serves the fixture frontend on 127.0.0.1:4395, with a fixed clock and mocked API/WebSocket traffic.
- Update committed snapshots with `pnpm test:ui-locks --update-snapshots` only for reviewed, intentional visual changes; refactors must produce zero diff.
- Capture PR screenshots with `pnpm screens -- --output-dir ./screenshots --scene conversation --viewport desktop --viewport phone`; omit filters to capture every scene and size. Keep captures outside `test-results`, which Playwright clears on each run.
- `--scale 2` captures at twice the pixel density, as the README's screenshots are.
- The capture command builds once and starts/stops its own loopback frontend; `--no-build` reuses this worktree's Playwright build, and `--base-url <origin>` uses an existing frontend instead.
- Neither command needs a backend; captures refuse production ports 4317/4318 and output directories under `/tmp` or `/var/tmp`, including symlinks.

The README's screenshots use only that synthetic fixture data. Refresh them
after a visual change:

```bash
pnpm screens -- --output-dir docs/images --scale 2 --viewport desktop \
  --scene workspace-overview --scene composer-busy-queue-light --scene settings-navigation
pnpm screens -- --output-dir docs/images --scale 2 --viewport phone \
  --scene workspace-overview --scene conversation --scene oracle-panel
```

## Icons

After changing `src/app-icon-design.ts`, regenerate the committed PWA icons and
the retained compatibility-shell icons:

```bash
pnpm icons:pwa
pnpm --dir shell icons
```

## Explore the code graph

The maintained [Graphify folder](../graphify/README.md) contains an offline
interactive graph, source-linked graph data, a report, and a reproducible
refresh command. Future agent sessions use it through the
`agentic-remote-navigation` skill.

```bash
python3 graphify/manage.py check
python3 graphify/manage.py query "KnowledgeRoot KnowledgeReader"
```

See the folder's setup instructions before the first CLI query. The graph
indexes tracked code locally; it does not send source to an external model.

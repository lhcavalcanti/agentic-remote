# Agentic Remote compatibility shell

Agentic Remote supports one client path: open the hub in a browser or install
its Progressive Web App (PWA). On iPhone and iPad, open the HTTPS hub URL in
Safari and choose **Share → Add to Home Screen**. On desktop, use a current
browser and its install-app action when available.

The files under `shell/` are retained compatibility artifacts. They are not a
supported client, distribution target, or installation path, and there is no
native-client roadmap. Do not publish or direct users to shell binaries.

## Retained release manifests

The compatibility manifests remain versioned with the web application so
existing checks and older integrations can detect a coherent release:

- `package.json`
- `src-tauri/tauri.conf.json`
- `src-tauri/Cargo.toml`
- the `agentic-remote-shell` package entry in `src-tauri/Cargo.lock`

Keep all of those versions equal to the root `package.json` version. The
repository's version-policy test enforces that relationship without requiring
binary build or installation examples.

Compatibility code, permissions, and manifests remain in place. Retirement of
this client path does not authorize deleting them or weakening their security
boundaries.

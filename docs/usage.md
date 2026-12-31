# Using Agentic Remote

What you can do from the app, and how the two providers differ. The
[application specification](app-spec.md) is the normative description of
every behavior.

## Sessions

- **New session**: choose computer, provider, folder, and the configured provider
  default model and agent mode. It opens at once: write and send while it
  starts, and what you send goes to it in order once it exists.
- **Open previous**: resume provider history known to Agentic Remote under the
  same session ID, including saved runtime settings and queued work.
- **Queue**: add, edit, or remove prompts while an agent runs.
- **Stop**: cancel the active response.
- **Ask**: use the header button or `/ask` (`/btw`) to ask a quick side question
  about a Copilot session. The thread docks above the message bar, which asks
  follow-ups until you go back to your message. The owning computer answers
  from the conversation without tools; nothing is sent to the session or saved,
  and an answer keeps coming while you work in another session.
- **Refer to another session**: type `@` and part of its name, on any computer,
  and choose it. Its name goes into your message, with an attached file that
  tells the agent what that session is about and what was last said in it. The
  other session is not disturbed. In UI v2, the file's chip in the conversation
  opens that session. The agent can also ask a Copilot session up to 10
  questions, answered from its history: "ask @Course Platform which port it
  uses". It can leave it up to 5 messages as well: "tell @Course Platform that
  port 4317 is taken". The message waits in that session's queue, shown there
  under the name of the session it is from, and the session can start working on
  it. Where it can do neither, the attachment says **Summary only** and why.
- **Runtime**: configure supported model, effort, context, and mode options.
- **Background tasks**: inspect live task progress, output, errors, timestamps,
  and cancel supported tasks from the status line's task count or `Alt+T`;
  in UI v2, or with that count turned off, **Session actions** lists
  **Background tasks**.
- **Skills / MCP servers**: use **Session actions** or `/skill`, `/skills`, and
  `/mcp` to inspect resource metadata without sending a prompt or changing
  configuration. Optional text after the command filters the list.
- **App settings**: searchable categories for Models, Folders, Remote machines, Oracle, Notifications, Interface, Skills, and App, plus Scheduler when its preview is enabled. Models holds separate default models and agent modes for Copilot and Claude; Oracle holds its own model. Folders holds each computer's folder for new sessions and for Oracle; App includes read-only Health details.
- **Session files**: browse, search, preview, and save Knowledge paths.
- **Knowledge**: a per-session panel that docks beside the conversation or
  expands over it, with an in-place folder tree, remembered expansion and
  scroll position, breadcrumbs, and keyboard navigation.
- **Shortcuts**: `Alt+↓`/`Alt+↑` move between sessions, `Alt+K` opens or closes
  the knowledge panel, and `Alt+Shift+K` expands or minimizes it.
- **Paperclip / microphone**: upload supported files or transcribe audio.
  Clipboard images and files paste into the same attachment flow when the
  browser exposes them as files; the picker remains available when it does not.
  With the Parakeet engine, the words appear while you speak (see
  [Voice](voice.md)).

[Oracle](oracle.md), an agent that knows every session, has its own guide.

### Desktop UI v2

Oracle and Knowledge share the right panel. Switch tabs with the mouse,
Left/Right, Home or End. Knowledge keeps the folder tree above the document;
expand it to read with the tree alongside. **Hide side panel** gives chat the
full workspace. **Show side panel** restores the last tab, or use the left
rail to open either tool directly. When space is tight, **Sessions** on the
rail brings the session list back in place of the panel.

Drag the divider or focus it and press Left/Right (Shift for larger steps).
Home or a double-click resets both tabs to the default width. Settings and
model configuration float above the workspace. **Ask** stays with the session.

## Providers

| Capability | GitHub Copilot | Claude Agent |
| --- | --- | --- |
| Streaming, queue, cancel, permissions, questions | Yes | Yes |
| Background task monitoring | Yes, when the Copilot runtime advertises it | No |
| Models and effort | Yes | Yes |
| tmux and SSH attachment | Yes | No |
| Native slash commands | Yes | Web commands only |
| External session discovery | Yes | Agentic Remote sessions only |
| Context management | Selectable where supported | Automatic |

Provider and execution-mode badges appear above each session name. Copilot
remains the default. Idle Copilot SDK sessions can be moved to tmux from the
session header. A session belongs to one provider; history is not transferred
between providers.

See [Provider compatibility](provider-compatibility.md) for the complete
matrix.

## Terminal-backed sessions

Copilot sessions can be tmux-backed. After the operator enables the dedicated
socket, attach over SSH as the account that runs Agentic Remote:

```bash
tmux -L agentic-remote attach -t agentic-remote
```

Replace the first `agentic-remote` if the operator chose a different socket
label, and the second if the managed session has a different name. For sessions
still on the legacy socket, use `tmux -L default list-sessions` to find the
session, then `tmux -L default attach -t SESSION`. Use the same `TMUX_TMPDIR`
as the service if it is set. If the service used a nondefault inherited
socket, attach with `tmux -S /absolute/path/to/socket attach -t SESSION`.
Existing panes keep their socket and are not moved or relaunched at cutover.

The dedicated socket keeps a bare `tmux` command run by Copilot from selecting
the managed server. This protects against accidents, not deliberate same-user
access. Legacy panes on the default socket remain exposed until they drain.

Where a user systemd manager is available, each tmux-backed Copilot runs in a
systemd scope of its own with `OOMPolicy=continue`: when the kernel kills a
tool it started for memory, that tool fails and the session keeps running,
where tmux's own pane scope would have stopped the whole session. Elsewhere
(macOS, and WSL, Linux, or containers without systemd) Copilot starts directly
in its pane. Set `AGENTIC_REMOTE_SESSION_SCOPE=off` in the service environment
file to always start it directly; `setup` and `update` keep the setting. Either
way it applies to sessions started or relaunched afterwards.

Claude Agent sessions are SDK-only.

## Skills, MCP servers, and other resources

Resource views distinguish live session reports, configured folder defaults,
and last-known metadata. Unsupported or not-yet-reported data is labelled
explicitly; opening the view never starts a provider turn just to inspect it.
MCP credentials, configuration values, URLs and raw connection errors are not
shown. See [Provider compatibility](provider-compatibility.md) for the
provider-specific inspection boundaries.

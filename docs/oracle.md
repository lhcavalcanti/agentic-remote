# Oracle

**Oracle** knows every session and hands work to new sessions, which it names and
badges **Oracle**. Internally it is still called the manager: its routes,
events, settings, and data directory use that name.

In desktop UI v2, Oracle is the first tab of the right panel, beside
Knowledge. Use the rail to reopen it. Switching away stops Oracle voice
input and keeps your draft. On v2 phones use the bottom bar; in the original
UI use the bubble at the bottom right of the conversation.

- **Ask | Delegate**: in **Ask**, Oracle reads your sessions and asks them side
  questions but never starts, messages, or stops one (`/oracle <question>` in
  a session asks the same way). **Delegate** lets it start and steer sessions.
- In **Delegate** it steers any session: it messages them, reopening closed
  ones, and answers their permission prompts (including folder trust) and
  questions so they carry on without you.
- Messages sent while it is busy wait in a queue where you can see, edit in
  place, and remove them.
- The microphone dictates to Oracle; the words land in its message bar.
- **Conversation** streams speech to local STT and plays local TTS while Oracle
  continues to use remote Copilot. It is disabled by default and keeps
  dictation as the fallback (see [Conversation mode](#conversation-mode)).
- **App settings → Models** chooses its model, and **Folders** the folder it
  starts sessions in on each computer. Both are kept on the hub; ask Oracle to start sessions
  somewhere else and it updates its folder.
- Sessions Oracle starts run the default model configured for their provider,
  else the provider's own default, unless you name one.
- On a desktop, drag the panel's left edge to resize it.
- Its notes are in `~/.agentic-remote/manager/memory/`.
- Optional structured memory is stored beside those notes in
  `~/.agentic-remote/manager/structured-memory.json`. Back up the complete
  `~/.agentic-remote/manager/` directory; release rollback does not rewind
  application data.

## Hub settings

`setup` keeps these hub settings across updates (the names predate "Oracle"):

| Variable | Effect |
|---|---|
| `AGENTIC_REMOTE_MANAGER=off` | Turns Oracle off on this hub |
| `AGENTIC_REMOTE_MANAGER_MODEL` | Oracle's default model until one is chosen in App settings; Copilot's default when unset or unavailable |
| `AGENTIC_REMOTE_MANAGER_REASONING_EFFORT` | Effort for that default: `low`, `medium`, `high`, `xhigh`, or `max` |
| `AGENTIC_REMOTE_MANAGER_STRUCTURED_MEMORY` | Durable typed memory: `off` (default, unchanged Oracle), `shadow` (local retrieval metrics only; Oracle's prompts and tools stay as in `off`), or `on` (bounded prompt context and memory tools) |

## Structured memory

Structured memory accepts explicit remember, correct, forget, search,
export, and empty-store import operations. It rejects credentials, sensitive
paths, unsupported personal data, and malformed or oversized records before
writing, including in imported metadata. Only `on` gives Oracle memory tools;
in `shadow` the API is the only way to change it. Global and
policy-authorized records cannot be corrected or forgotten by a user request.
Searches never store their query, so long or private-looking messages still
retrieve memory. State
files that other users can read are tightened to owner-only on startup, or
refused if another user owns them. `off` leaves any existing structured-memory
files untouched.

## Conversation mode

Conversation mode must be installed and enabled explicitly; `setup` never
downloads its speech profiles (it installs only the dictation model):

```bash
agentic-remote voice-install fast-en
# Research-only pt-BR ancestry requires an explicit acknowledgement:
agentic-remote voice-install multilingual-quality --accept-research-only
```

The installer prints notices before network access, enforces HTTPS-only bounded
downloads, verifies compressed and expanded archive metadata plus SHA-256,
rejects special archive entries, and serializes atomic publication. Add the
printed `AGENTIC_REMOTE_VOICE_*` settings to the protected environment file,
then separately opt in with `AGENTIC_REMOTE_ORACLE_VOICE=on`.

Speech recognition and synthesis run on the selected hub or paired node. Raw
PCM, synthesized audio, and partial transcripts are not persisted. Each final
is submitted once as a normal Oracle message, remains in Oracle conversation
history, and goes with Oracle context to remote Copilot; no separate voice
transcript or recording artifact is kept. Browser support requires microphone,
AudioWorklet, Web Audio, and WebSocket APIs; unsupported browsers continue to
offer dictation. See
[Oracle Conversation mode](oracle-conversation.md) for paired-node setup,
measured limitations, removal, and troubleshooting, and
[voice asset notices](licenses/oracle-voice.md) for LJSpeech, the
research-only Faber/Lessac ancestry, OpenMDW, GPL/eSpeak, and model terms.

The [session manager design](design/session-manager.md) explains how Oracle
works.

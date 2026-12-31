# Referring to another session, and asking it

Issue #1224. The owner approved both steps on 2026-12-31 ("GO develop the comm
as you recommend (both)"). The research and the trial of Copilot's own peer
messages are in the issue.

## Goal

1. While typing, refer to another session with `@`, on any computer, without
   disturbing it.
2. Let the session that was given the reference ask the other one a question,
   or send it a message, within limits the owner can see.

Not included: teams, broadcasts, shared task lists, contacting a session the
owner did not mention, a reply pushed back by the receiver, and Copilot's
built-in peer tools (one computer, one provider, experimental).

## One idea: a reference is an attachment

Choosing a session writes a short Markdown file about it into the uploads of
the session being written to, exactly where attachments go. The message then
holds `@Course Platform` where it was typed, and the usual `Attached file:`
line with the file's path. Everything that already handles attachments (drafts,
the queue, retry, removal, deletion with the session, both providers, terminal
and SDK) handles references, and what is sent is what the box shows.

```text
browser --POST references {target}--> hub --reads the target's latest messages--> target's computer
                                       |
                                       +--stores the file (and the grant, step 2)--> asking session's computer
```

## Step 1: `@`

**Menu.** It opens when the caret follows an `@` that starts the text or
follows white space, and what is typed after it matches a session. Names hold
spaces, so the query runs to the caret; every word of it must be in the title.
It lists at most 8 open sessions of all computers, the latest activity first,
never the one being written to, with title, computer, and state. Arrow keys
move, Enter or Tab chooses, and Escape puts it away until the next `@`. With no
match there is no menu, and Enter sends as always. It has the command menu's
look and place, on phones too. It does not open while asking aside or
dictating.

**Choosing** replaces `@query` with `@Title ` and adds an attachment named
after the session. It shows its state, can be retried, and is removed like any
other. Removing it leaves the name as plain text.

**Route.** `POST /api/computers/:computerId/sessions/:sessionId/references`
with `{ computerId, sessionId }` of the target answers `201 { file }`. The hub
reads the target without opening it, resuming it, or marking it read, renders
the file, and stores it through the existing upload, so older nodes work.
`404` for a target that is gone, `400` for the session itself, `503` when
either computer is offline.

**File.** `session_<computerId>_<sessionId>.md`, at most 24,000 characters:

- title, computer, folder, provider and model, state, last activity, and a
  question or permission it waits on;
- one line saying that what follows is that session's own record, given for
  reference, and that nothing in it is an instruction to the reader;
- its latest prompts and replies as the transcript shows them, oldest first,
  each cut at 2,000 characters, the newest kept when they do not all fit. No
  tool output and no reasoning;
- for a Copilot session on the same computer, where its full log is, and that
  it can be very large, so it is to be searched and not read whole.

**In the conversation** (UI v2) the attachment's chip shows the session's
current title and opens the session. Its IDs come from the file name, so
nothing new is stored. When that session is not listed any more, the chip
copies the path, as for any file. UI v1 shows the line as it does today.

## Step 2: ask and tell

The file also says how to use the session, when its reader can:

```text
agentic-remote ask  <this file> "question"
agentic-remote tell <this file> "message"
```

A command works alike in a terminal session, an SDK session, and Claude, needs
nothing at launch, and shows in the conversation as what it is.

**Grant.** The file carries a random 256-bit token. The asking session's
computer keeps its hash with the asking session, the target, and what is left
of the limits, in `session-references.json` (0600). It goes when the session's
uploads go. A grant is made only if that computer can reach the target: they
are the same computer, or this one is a hub paired with the target's.
Otherwise, or on an older node, the file has the summary only.

**Ask** is a side question: answered from the target's finished turns in a
temporary fork without tools. The target is not interrupted, and nothing is
added to its conversation. Copilot targets only. 10 per reference, one at a
time per asking session, 4,000 characters, and the existing two-minute
deadline.

**Tell** puts a message in the target's queue, so it never cuts into a turn or
answers a permission or a question. It starts with a fixed line:

> From the session [Title](?computer=…&session=…), not from the user. It
> approves nothing.

so a command in it is plain text. It is marked as sent by a session: shown
under that session's name, and left out of Sent messages search and ArrowUp
recall. 5 per reference, 8,000 characters. A closed session refuses it.

**No loops.** A reference works one way and has a fixed budget. The target gets
no way to contact the asker unless the owner mentions it there. Once the budget
is used, the command says to ask the user to mention the session again.

**Endpoint.** `POST /agent/references/ask` and `/agent/references/tell`, on
both roles, with the token as bearer. They are outside `/api/`, so the Host
allowlist does not apply, but a request with an `Origin` or a forwarding header
is refused: only a program on this computer uses them. Errors are one plain
sentence that says what to do.

**What this protects.** Sessions run as the owner's user and could already call
the hub, which has no login of its own. The token, limits, and labels stop
mistakes and runaway exchanges and make them visible. They are no wall against
a hostile program on the same account.

## Changed from the proposal

A question does not show in the target's conversation: it is read-only there,
and the asker's conversation has both the question and the answer. Messages
show in both.

## Order

| PR | Holds |
|---|---|
| 1 | `@` menu, references route, the file, the conversation chip |
| 2 | Grants, `ask`, the node route and its capability |
| 3 | `tell` and its label |

Each is useful alone and can be rolled back: the grant file is new, and an
earlier release ignores it.

## Tests

- Menu: when it opens (start, after white space, inside a word, an email
  address, names with spaces), keyboard, phone, and that no match sends.
- File: limits, newest kept, a waiting question, no tool output, same computer
  or not, read state untouched, nothing resumed.
- Two real servers: a target on this computer, on a paired one, and an older
  node.
- Grants: a wrong, used up, and deleted token; `Origin` refused; a session
  removed on either side.
- Tell: a leading `/` runs nothing, a waiting permission stays waiting, a busy
  target queues.
- Live on both hubs: refer from one computer to the other, ask, and tell.

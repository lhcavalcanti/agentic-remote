# Folding tool calls into runs

Design draft for review, December 5, 2026 (UTC). Refs
[#764](https://github.com/lhcavalcanti/agentic-remote/issues/764).

## Why

A busy session is mostly tool rows. On a coordinator session, 491 of the last
500 transcript rows were tool calls: 321 belonged to one sub-agent, and the
other root-level calls came in 8 back-to-back runs, the longest 16 calls.
Folded, the same window is about 17 lines. Copilot CLI already folds a run of
calls into one line (**● Ran 2 commands · 1 failed**) that opens on request.

## What folds

- **Runs.** Two or more root-level calls in a row, with no user, agent, or
  command message between them, are one line. A single call stays a row.
- **Agents and skills** keep their own row and title: they are headings, and a
  sub-agent's title is usually the most informative line in a coordinator
  session. The calls made inside one fold into a line of the same kind under
  it, closed by default (they were always open before). An agent or a skill
  therefore also ends a run.
- **Carried rows**, drawn from before the rendered history because they run,
  are open, or own visible calls, never join a run: they were not next to
  what they are drawn beside. Calls inside an agent still fold under it,
  carried or not; a running one is named on the fold's line.

Grouping, wording, and state rules live in `src/activity-runs.ts`, a pure
module with unit tests; `src/ActivityFold.tsx` draws the line.

## The line

| Calls | Phrase |
| --- | --- |
| Bash, Read/Write/Stop/List Bash, Shell, PowerShell | ran N commands |
| View, Read | read N files |
| Edit, Create, Write, Apply Patch | edited N files |
| Grep, Glob, anything with Search in its name | searched N times (once) |
| Web Fetch, Web Search | fetched N pages |
| Sql, Session Store Sql | ran N queries |
| Agent (or Task) | started N agents |
| Read Agent, List Agents | checked N agents |
| Write Agent | messaged N agents |
| Skill | used N skills |
| Any other MCP tool | used N MCP tools |
| Anything else | used N tools |

- Kinds appear in the order each first came, at most three, then **and N
  more**, N counting the calls left. The first word is capitalised:
  **Ran 6 commands, read 3 files, and edited 2 files**.
- Reads and edits count the files the calls name, so three edits of one file
  edited one file. Calls naming no file count one each.
- Failures follow as **· 1 failed** in the error colour; the glyph stays the
  finished **●**, since the run as a whole did not fail.
- The time runs from the first start to the last finish, formatted as rows
  format theirs. A call an abort or a recovery ended has no recorded finish,
  so the time is then unknown (**—**), as that call's row shows it. An
  agent's line counts every call inside it, nested agents' and skills'
  included.
- While any call inside runs, the glyph is the app's spinner, the time counts
  whole seconds since the first start, and a second line names the newest
  running call: **Running: Bash · Check the field guide links**, or the tool
  and what it works on when the call has no description. A folded line holding
  the current call carries its highlight (undimmed).

## Opening

- The line is a disclosure button with `aria-expanded` and `aria-controls`;
  its accessible name says what the calls did, the failures, and the time
  (**Activity: ran 6 commands, read 3 files, and edited 2 files; 1 failed;
  1 min 12 s**), or the running call instead of the ticking time. An agent's
  line starts **Activity in agent(explore)**. Native button behaviour gives
  Enter and Space; it shares the rows' focus ring and is at least 40px tall on
  touch. The text truncates with an ellipsis; the chevron has its own column.
- Opening shows the calls as rows, indented as a group's are; each row still
  opens onto its details. Folded calls are not drawn at all.
- Opening stops following the end and closing brings the line back into view,
  as a row does.
- The reader's choice is kept per session while the page is open, beside the
  open rows, keyed by the run's first call or the agent's or skill's row, so a
  run keeps it as it grows. Until the reader chooses, a fold opens around a
  call whose row they have open, so a call they are reading does not vanish
  when the next call folds it into a run; closing that call then keeps the
  fold open, as if the reader had opened it.
- Keyboard focus on a row that an update draws anew, as when the next call
  folds it into a run or it becomes an agent's row with calls under it, moves
  to what stands for it now: the same row, or the fold's line.

## Not in this draft

- An open fold pushed past the rendered history (250 rows) is not carried the
  way an open row is; its calls leave with the window.
- The running time compares the browser's clock with the owning computer's
  timestamps; skew shows as a wrong elapsed time (never below zero).
- Claude Agent rows carry only the tool name, so their reads and edits count
  calls rather than files.
- An agent's line counts the calls held in the transcript window; calls from
  before the window are not counted until they are read.
- UI locks (`conversation-tool-rows`, `tool-call-details`, the touch-target
  lock that opens a tool row, and the new `activity-runs` scenes), the
  Playwright suite, and the version bump wait for the design to be approved.

## Open questions

1. Fold from two calls, as Copilot CLI does, or from three?
2. Keep a running run folded with its newest call named under it, or show the
   newest call as a row below the folded line?
3. Fold sub-agent calls by default (the specification already says sub-agent
   internals SHOULD stay hidden), or keep them open as today?
4. Wording: "checked N agents" and "messaged N agents", "searched once",
   "fetched N pages" for a web search, and "and N more" counting calls.

# Folding tool calls into runs

Design drafted December 5, 2026 and approved as drafted December 6, 2026
(UTC). Refs [#764](https://github.com/lhcavalcanti/agentic-remote/issues/764).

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
- **Across the rendered history's cut** (its latest 250 rows), rows nest and
  fold as they do in everything held, in order, with the rows the hub
  carries before the window (running calls, and the agents and skills held
  calls belong to) in front: a call that came after an answer stays outside
  its agent even when the answer is cut. A fold comes along whole whenever
  any of its rows does: a run the cut goes through is drawn with every call
  under its first held call's key, an agent's or a skill's calls before the
  cut come with its row, and a running or open call from before the cut
  brings its whole run, or its whole agent or skill, so the line never counts
  only part of it. A fold wholly before the cut also stays drawn while the
  reader has it open, as an open row does; closed there, it stays in place
  until it is back inside the history or the reader moves to another
  session. Any other row carried from before the cut, because it runs or is
  open, nests and folds only with the rows it stood beside.
- **Reading earlier messages.** A run that starts where the held messages do
  can grow as earlier ones are read. It keeps the key the reader turned it
  by, and with it its open state, closed again there included; the run the
  reader is at when they ask for earlier messages keeps its key too, so the
  line they were reading stays where it was. Keeping that key is not a
  choice of the reader's: the line still opens around a call they have open,
  as when a running call the hub carried joins it once it is read.
  **Show earlier** anchors on
  whatever holds the first row drawn in order, a fold that started before it
  included; when that row is drawn anew, as a single call is once earlier
  calls fold it into a run, the line that stands for it now takes its place.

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
- While any call inside runs, the glyph is the app's spinner and a second line
  names the newest running call: **Running: Bash · Check the field guide
  links**, or the tool and what it works on when the call has no description.
  A folded line holding the current call carries its highlight (undimmed).
- The running time, in whole seconds, runs from the fold's first start to as
  far as the owning computer's clock has got: the newest time it logged for
  the calls (a start or a finish), moved on once a second by however far
  this page's monotonic clock has run since. No clock's reading is set
  against the owning computer's timestamps, so skew cannot shift it and
  correcting the wall clock cannot move it; how far that clock has got never
  goes back, nor below what was logged, so earlier calls joining the fold
  lengthen its time rather than start it over. A timestamp that trails the
  time already shown leaves the timer counting from its existing baseline.
  A page opened during a long call starts from the time logged so far and
  counts on from there, so it can trail the real time until the next
  timestamp arrives. A page whose
  wall clock stands still, as a test fixture's does, shows no time passing.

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
  open rows, keyed by the run's first held call or the agent's or skill's row,
  so a run keeps it as it grows. Until the reader chooses, a fold opens around
  a call whose row they have open, so a call they are reading does not vanish
  when the next call folds it into a run; closing that call then keeps the
  fold open, as if the reader had opened it. An explicit close stays
  recorded, even around an open call. Closing a fold past the cut can keep
  it in place temporarily; switching sessions releases that pin, not the
  choice to close the fold.
- Keyboard focus on a row that an update draws anew, as when the next call
  folds it into a run or it becomes an agent's row with calls under it, moves
  to what stands for it now: the same row, or the fold's line.

## Decisions

The owner approved the draft's choices as they stand: folding from two calls,
as Copilot CLI does; keeping a running run folded with its newest call named
under it; folding a sub-agent's calls by default; and the wording above.

## Known limits

- An agent's line, and a run's, counts the calls the browser holds: the
  transcript window it reads (the latest 500 rows) and any earlier pages
  loaded. Calls from before that are not counted until they are read.
- Claude Agent rows carry only the tool name, so their reads and edits count
  calls rather than files.

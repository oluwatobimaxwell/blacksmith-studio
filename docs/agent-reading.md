# Agents reading less, working as well

**Status:** design · **Scope:** every agent run on a ticket: implement, fixes, CI fixes, review, QA, answers

**The rule:** quality holds or rises. Speed comes from giving the agent what
it would otherwise go and find, never from asking it to look less.

A run spends most of its time reading. A fixes round opens a dozen files it
wrote an hour earlier, QA greps the whole change again, and a CI fix reads
around a failure the report already pinned to a line. This costs time on
every run and money on every token, and the owner sees a long "Reading…"
before anything changes.

## Why

1. **No memory between runs.** Every run is a new Claude Code session. A
   fixes round does not have the transcript of the session that wrote the
   change, so it re-reads the code to learn what it did. (Resuming a
   session is step 6 of `docs/ticket-coordinator.md`, not built.)
2. **Told what exists, not what it says.** `BranchSoFar` gives a continuing
   run the branch's commit subjects and the names of the files it changed:
   not their contents, not the diff. Each name becomes a file to open.
3. **No map of the project.** Each session finds the layout, the
   conventions and where things live for itself. The codebase summary and
   graph we already build are not in any agent's prompt.
4. **Prompts that ask for it.** QA grounds every case in the code and greps
   for everything that uses what changed; review reads the change and what
   it touches; fixes read what is there before changing it. Right in
   themselves, but with nothing handed over they are done from nothing,
   every time.
5. **One step per file.** Reading and searching are one tool call each, so
   even a well-aimed run is many steps.

## Decisions

- **Context is added, reading is never forbidden.** Every change below hands
  the agent more to start from. None tells it to skip checking something,
  and every prompt keeps saying: read the code for anything the handover
  does not settle.
- **Resume the agent's own session.** A fixes round, a CI fix, a follow-up
  and an answer continue the session that wrote the change, where its
  transcript still exists, instead of starting a new one. The session id is
  kept on the run, and the next run of the same kind of work asks the SDK
  to resume it. Where it cannot (the transcript is gone, the model changed,
  it is too old), the run starts fresh with the handover below. A resumed
  session is also told what changed since it last ran (new pushes, review
  notes, the owner's messages), so it does not work from a picture that is
  out of date. First: confirm what the SDK keeps (`session_store`), for
  how long, and where it lives relative to a sandbox that is thrown away.
- **Hand over the diff, not the file list.** `BranchSoFar` gives the
  branch's diff against its base, capped (for example 1,500 lines, the
  largest files cut to their hunks), with the file list after. The agent
  starts from the change, and opens a file only for what the diff does not
  show.
- **A project map in every prompt.** A short section from the codebase
  summary the project already has: the layout, the conventions, the key
  files and entry points. Capped (for example 300 lines) and the same for
  every run on the project, so it stays cheap and cacheable.
- **Point CI and review fixes at the lines.** The CI report's annotations
  and a review's findings already name file and line. The brief says to
  start there, not to stop there: the agent still follows the cause to
  wherever it leads, and still checks the fix does not break what else uses
  the code it touched.
- **QA keeps looking for regressions.** With the earlier cases handed over
  whole (built) and the diff in hand, QA spends its reading on what the new
  change touches and on everything that uses it, which is where regressions
  are, rather than on re-deriving cases that already stand.
- **Measure speed and quality together.** Each run already records its
  steps, and the flow records what happened next. Per run kind:
  - speed: reads, searches and commands, time to the first edit, time and
    cost to finish;
  - quality: how often a change passes review first time, how often CI
    passes after a fix, how many QA cases the owner marks failed, how often
    the owner sends work back, and how many review findings recur.

  Each change is shipped behind a project setting, compared on both sets of
  numbers against runs without it, and kept only if quality holds. One that
  is faster but worse is rolled back.

## Baseline, before the code graph

Succeeded runs from 22 to 25 September 2026, before any run had the code
graph. Tokens are what the model read: input, cached and cache writes
together. A run's usage is the usage recorded for its project and kind
while it ran, so a run with none recorded is left out of the token and
cost columns.

| Run | Runs (with usage) | Median minutes | Median tokens read | Median tokens written | Median cost |
|---|---|---|---|---|---|
| Implement | 18 (11) | 11.1 | 2.38M | 54.5k | $0.18 |
| Fixes | 16 (12) | 6.9 | 1.10M | 38.5k | $0.10 |
| Review | 29 (29) | 3.6 | 442k | 17.3k | $0.05 |
| QA | 10 (10) | 2.2 | 363k | 12.2k | $0.05 |
| Pull request | 14 (10) | 0.7 | 134k | 3.9k | $0.02 |

The same numbers, taken again once enough runs have had the graph, are
the comparison. Quality is compared beside them: how often review passes
first time, how many rounds of fixes a ticket takes, and how many QA cases
the owner marks failed.

## Changes

One change at a time, each dated, so runs can be grouped by what they had.
A ticket keeps its sandbox between runs, so a run has what its sandbox
started with, not what was latest when it ran.

| When (UTC) | Change |
|---|---|
| 2026-09-25 18:55 | Code graph in every new sandbox, 9 tools, a general note on using it. |
| 2026-09-25 19:05 | 22 tools: everything that reads the graph, for coding, review, QA and security. |
| 2026-09-25 19:20 | The first graph call named by kind of work, before any file is opened. |
| 2026-09-25 19:33 | Writing starts from a search for what the task names, not the general context call, which named unrelated code on TDNTY-001. |
| 2026-09-26 | A branch picked up again is handed its diff (up to 1,500 lines; a file over 400 is named instead), not the list of its files. |
| 2026-09-26 | Fixes start at the file and line each finding or failed check names, then follow the cause and what else uses that code. |
| 2026-09-26 | Every run opens with the project's layout from its default branch: the same text each run, so it is cached. |
| 2026-09-26 | A teammate's writing run carries on the session its last writing run on the ticket ended in, when the sandbox still holds it. |
| 2026-12-13 | Code graph removed: it was built before every turn (up to 3 minutes on a first build) whether or not the turn needed it, and largely repeated Claude Code's own search. Chats in a sandbox get Claude Code's `LSP` tool instead, over TypeScript and Python language servers that start only when the agent first touches such a file. |

## Evaluation

Live runs say whether the graph is used; they cannot say whether it helps,
because no two tickets are alike. That is answered on a fixed set:

- **The set:** 10 past tickets with a known good outcome (accepted, CI
  green), mixed between implement and fixes, on at least two projects, one
  of them large.
- **The replay:** each ticket run from its base commit in a fresh sandbox,
  with the graph and without it, twice each, nothing pushed.
- **Speed:** tokens read, tool calls, files opened, minutes, cost.
- **Quality, graded blind** (the grader does not know which arm it is
  reading): the reviewer's verdict and findings on each change, and how
  much of the accepted change it matches. The owner reads a sample of pairs.
- **The rule:** the graph stays only if quality is no worse and reading
  falls. Every later change to the prompts or tools runs the same set first.

About 40 runs at today's median costs: a few dollars.

## Out of scope

- A different model per kind of run.
- Caching file contents across runs on our side.

## Build order

1. The code graph in every sandbox (built; removed 2026-12-13 for Claude Code's `LSP` tool).
2. The diff in `BranchSoFar` (built).
3. Pointing CI and review fixes at their lines (built).
4. The project map in the prompt (built).
5. Resuming the session (built): the SDK keeps each session's transcript in
   the container, and a ticket keeps its container between runs, so a
   run resumes when its sandbox is the one the session ran in.
6. The replay evaluation (`docs/replay-evaluation.md`), to judge all of it.

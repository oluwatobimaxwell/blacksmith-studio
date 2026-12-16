# Replay evaluation

**Status:** design · **Scope:** judging a change to how agents work (the code graph, prompts, tools) on fixed past tickets before and after

The code graph was removed on 2026-12-13 before this was built, so the `graph` variant below no longer exists.

A change is kept only when, on the same tickets, quality is no worse and
reading falls. Live runs cannot show that: no two tickets are alike.

## The set

- **A case** is a finished ticket, frozen once: its brief (title,
  description, code), the commit its work started from (the base), and the
  change that was accepted (its merged pull request's files).
- **Picked from** tickets that are done, whose pull request is merged, and
  whose first sandbox recorded a base commit.
- **Today** that is about 8 tickets on one project (therapy intake and
  consent, a small repository). A larger project joins the set when one
  has finished tickets.

## A replay

- **Variants:** `plain` (no code graph) and `graph`. More are added as
  later changes need them.
- **Each replay** leases a fresh project sandbox, checks out the case's
  base, and runs the implement step's own prompt for the ticket. The
  agent works as usual; its change is committed inside the sandbox, read
  as a diff, and thrown away with the sandbox. Nothing is pushed, and
  nothing touches the ticket.
- **The variant** is a per-run request to the sidecar. It can only turn
  the graph off: a sandbox is still the only place it can be on.
- **Two trials** per case and variant, since an agent does not do the same
  thing twice.
- **Not billed:** replays are ours, so their usage is kept on the replay,
  not charged to the project.

## What is measured

- **Speed:** tokens read, tokens written, cost, minutes, tool calls by
  kind (reads, searches, commands, edits, graph calls).
- **Quality,** graded blind by Claude, a different model family from the
  one doing the work: given the brief, the accepted change and the
  replay's change, without knowing the variant, it answers whether the
  change does what the ticket asks, what is missing or wrong, and a score
  from 1 to 5.
- **The owner** reads a sample of pairs to check the grader agrees.

## The report

Per variant: medians, and the percentage change from `plain`. Per case:
each trial's numbers side by side, so one odd ticket is visible rather than
hidden in a median.

## Commands

- `replay_cases`: freeze the cases (idempotent; `--refresh` re-reads them).
- `replay_run --variant plain|graph --trials 2 [--case CODE]`: run replays.
- `replay_grade`: grade the ungraded.
- `replay_report [--variants plain,graph]`: the table.

## Out of scope

- Replaying review, QA and fixes: implement first, where the reading is.
- Running a repository's tests: sandboxes cannot run them.
- Replays on a schedule.

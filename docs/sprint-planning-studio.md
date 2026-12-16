# Sprint Planning Studio

**Status:** design · **Replaces:** autopilot planning in the team app. The apprentice app keeps autopilot unchanged.

## Why

Today a sprint is generated in the background (two sandbox runs, minutes,
metered) and the team can only accept it or ask for changes. A real team
plans together: it collects what needs doing, agrees a goal, breaks it
down, orders the work and checks it fits. The studio is where that
happens, with the AI as a planning partner rather than the author.

## What the studio is

One page per draft sprint, laid out like the task studio (`SplitScreen`):

| Area | Holds |
|---|---|
| **Inputs** (left) | Notes for this sprint: picked from the project's captured notes or written here. Free text, bugs, ideas, links. |
| **Plan** (centre) | The goal and a short brief at the top, then the tasks as a list or a dependency graph. Everything editable in place. |
| **Partner** (right) | A conversation with the EM, who can read and change the draft, plus the result of each AI action. |

## The flow

1. **Collect.** The team adds notes. Nothing is generated yet.
2. **Goal.** The team writes a rough goal; **Sharpen goal** asks the AI for
   a clearer version and a success line, grounded in the notes. The team
   keeps, edits or ignores it.
3. **Break down.** **Suggest tasks** proposes tasks from the goal and notes
   (title, outcome, rough size), each shown as a suggestion to accept,
   edit or drop. The team can also add tasks by hand.
4. **Relate.** **Suggest order** proposes dependencies between tasks
   ("B needs A") with a one-line reason each. Accepted ones draw edges in
   the graph; cycles are refused.
5. **Check.** **Is this workable?** reviews the draft: does every task serve
   the goal, is the goal covered, does it fit the people and the two
   weeks, are there missing dependencies. It returns findings, never edits.
6. **Commit.** The team commits the sprint. Tasks move from draft to To do,
   ceremonies are booked, and the sprint becomes Planned (or Active if
   started). Committing needs project-manage permission, as accepting
   does today.

Tickets are written as short outcomes during planning. A task's full
brief can be written on demand (**Write the brief**), using the existing
grounded ticket writer, so the expensive run is only paid for tasks the
team asks for.

Every step can also be done by talking to the EM in the Partner panel,
from the first release: the buttons and the chat act on the same draft.

## Decisions

- **A draft sprint is a real sprint in a new `draft` status**, holding
  `draft` tasks. Drafts are hidden from sprint lists, boards, counts and
  auto-start; only the studio shows them. Commit is the one transition
  out. This replaces `awaiting_acceptance` for studio-made sprints and
  removes the "no tasks before acceptance" guard for drafts only.
- **Task relationships are a new model**, `TaskDependency(task, depends_on)`,
  within one sprint, cycle-checked on write. The board and task page show
  "blocked by" once this exists.
- **AI actions are single, structured, metered turns** (`run_tool_turn`
  with a schema per action), seconds not minutes, and never write on
  their own: every result is a suggestion the team applies. The
  sandbox is used only for **Write the brief**.
- **No autopilot in the team app.** The apprentice app keeps today's
  generated sprints, proposal cards and accept or request changes.
- **A draft belongs to the project.** Any member edits it; only managers
  commit it.
- **Live for everyone in the project** over websocket v2: the studio
  publishes on the project's `sprint` topic (`studio.*` actions), so two
  people planning together see each other's edits.
- **Notes are `ProjectNote`**, linked to the draft when picked and moved to
  `in_task` when a task that came from them is committed.

## Boundaries

- Blueprint road maps keep creating committed sprints mechanically
  (`RoadmapInstaller`); they never open the studio.
- The repository check (`precheck`) still gates opening a studio.
- Several drafts may exist at once, like several active sprints.
- The EM chat keeps its planning tools; in the studio they act on the
  draft, and their calls show as tool cards.

## Build order

1. Draft sprint, draft tasks, notes panel, manual editing, commit. No AI.
2. AI: the four actions and the Partner chat with the EM acting on the
   draft.
3. Dependencies: model, suggest order, graph view.
4. **Write the brief** per task.
5. In the team app, **New sprint** opens a studio; the autopilot entry
   points (`plan-next-sprint` auto, brief hop into #planning) leave the
   team app only.

## Open

- Capacity: whether "fits the people" uses assignee counts only, or a
  per-person availability the team sets.

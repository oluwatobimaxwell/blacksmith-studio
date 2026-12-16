# Agent-worked tasks — a teammate takes a ticket end to end

**Status:** a teammate writes the change, pushes it and opens the pull request;
the fix loop and acceptance are not built · **Substrate:**
`services/developer/` · **Surface:** `frontend/apps/user/src/pages/task` and
`pages/task-studio`

An AI teammate is assigned a ticket, opens a branch, writes the change, opens a
pull request, and answers Lars' review until it passes. A human then accepts it
or sends it back. The studio is where that run is watched and where the human
acts.

---

## Scope

Today the apprentice writes the code and the agent roster is the team around
them. This adds the inverse: the agent writes the code and the human holds the
outcome. It is additive. Nothing about the apprenticeship path changes.

**Gated on `Project.allows_ai_teammates`** — professional mode *and* the
project having switched teammates on (`apps/projects/models/project.py:425`).
Two conditions asked as one question, so the endpoint, the settings form and
the task page cannot compose them differently.

---

## Decisions

**One new task status: `awaiting_acceptance`.** Not `assigned`, not
`changes_requested`. A ticket a teammate is fixing is `in_progress`, which is
what is true. A failed verdict already lives on `ReviewRound.result`; a second
copy on the task is a second source of truth.

**Two project switches, not one, and neither is implied by the mode.**
`ai_teammates_enabled` (off by default) is whether agents may be put on tickets
here at all; `requires_human_review` (on by default) is whether their work waits
for its owner before it closes. The mode says what a project is *for*, and
letting an agent write into a repository is a separate decision a team makes.

An earlier draft had acceptance follow from the assignee with no flag at all.
That is wrong for the same reason the first switch exists: a team can want
teammates and not want a gate in front of every ticket they produce, and the
product should not answer that for them. Project-level only — there is no
per-task override, so there is no question of which wins.

**`awaiting_acceptance` and `walkthrough` are mutually exclusive.** Both are "a
human has to say yes", asking different questions. The walkthrough asks whether
the person who did the work can explain it, which has no subject when an agent
did it. Assignee decides which gate applies; `requires_human_review` decides
whether the acceptance one runs at all.

**Board placement:** inside the In review lane, like `walkthrough`
(`apps/sprints/models/task.py:70`). It is added to `BOARD_STATUSES` and is an
open state, so a sprint cannot complete while work sits in it.

**Three fix cycles, then escalate.** A fourth failed verdict moves the task to
`awaiting_acceptance` with the review history attached, rather than dispatching
again. This is also the only route by which a human accepts work Lars failed:
escalation, not an ordinary edge out of a failed verdict.

Escalation ignores `requires_human_review`. That switch says a passing ticket
need not wait for anybody; it does not say a stuck one should keep spending
money unattended.

**A verdict is scoped to a sha.** `ReviewRound.commit_sha` already exists and is
unique per pull request. `DoneGate` compares the approved round's sha against
`PullRequest.head_sha`; a mismatch is not an approval. Requires the
`synchronize` webhook branch to write `head_sha`, which it does not today
(`apps/github/services/webhook_dispatch.py:145`). Fixes the stale-approval hole
for human authors at the same time.

**The human merges.** A teammate opens the pull request and never merges it.

**The run's log is a message, not a table.** `InPlaceMessage`
(`apps/ai/services/in_place_message.py`) already posts a message and rewrites it
as work proceeds, throttled and broadcast. A run writes into the ticket's
`task_context` conversation through a 20-line subclass, so the live log costs no
table, no event type and no socket work — and the panel that shows it becomes a
conversation later by rendering what is already there. `TaskRun` holds the
outcome (state, branch, sha, pr) and nothing per step.

**The sidecar reads by default; writing is one lane through it.** The
`claude-code` container runs an agent over repository content we do not control
and holds every project's source, so its allowlist has no writer, its prompt
says it cannot change the tree, and the workspace is mounted read-only. A
writing run opts in per request and is granted a pen only over a throwaway
worktree — enforced in the handler (`_is_worktree`) and again by the mount, one
read-write volume at `.worktrees` inside the read-only workspace. It may not run
the repository's own commands: a teammate that could run the tests would write
better changes, and would do it by executing untrusted code next to a
credential.

**A project's worktrees are its own directory.** `.worktrees/<project>/<tree>`.
Flat, discarding a project reached the one path it could name and orphaned every
implementation tree, and no tree could say whose it was without parsing its
name.

---

## Lifecycle

```
todo ──assign to agent──▶ in_progress ──PR opened──▶ in_review
                              ▲                          │
                              │                          ▼
                              └──changes_requested── review verdict
                                  (max 3, then escalate)  │ approved
                                                          ▼
                                              awaiting_acceptance
                                                   │            │
                                            accept │            │ request changes
                                                   ▼            ▼
                                                 done      in_progress
```

`todo → in_progress` happens on dispatch, not on assignment, so a queued run
does not read as work in flight.

With `requires_human_review` off, a passed review closes the ticket and
`awaiting_acceptance` never appears.

Existing policy holds: any engineer can flip any task, accountability sits in
the audit log rather than in access control
(`apps/sprints/services/tasks/task_service.py:509`). The gates in front of `done` are
what this adds to, not a transition table.

---

## Built

The half that needs no run: a ticket can carry a person and an agent, and the
page says so.

**The pair.** The `assignee_user` XOR `assignee_agent_slug` check constraint is
gone (`sprints/0034`). `Task.assignee` is declared rather than left to
`ActorOwnedModel` (`apps/sprints/models/task.py:289`), because `TeamMate.kind`
answers "agent" whenever a slug is present — right for `created_by`, and it
would have repointed the board card, the digests and the pulse rows of every
ticket that gained a teammate. `assignee` names the person, `teammate` names the
agent (`:311`).

**`POST /tasks/<id>/teammate/`** (`apps/sprints/views/task.py:334`), separate
from `assign` because it answers a different question and carries rules `assign`
does not. Three bodies: a slug names one, `""` takes the teammate off, an empty
body lets the domain decide. Each touches only its own column.

**Domain auto-assign.** `TopicTutorResolver` gained `_IMPLEMENTER_ROLES`
(`apps/teammates/services/topic_tutor_resolver.py:83`) beside its two existing maps.
A third map, because "who answers about this work" and "who does it" differ in
both directions: the EM answers about anything and implements nothing, and every
domain needs an answer here where the tutor map leaves most to the fallback.
`ai_engineering` goes to the backend senior rather than to Staff — Lars reviews
every pull request, and GitHub refuses a verdict on a change its own reviewer
opened.

**The task page** shows a teammate picker (gated on `allows_ai_teammates`, and
still shown on a ticket that already has one), and the workstrip switches voice:
`derive-teammate-step.ts` is a sibling of `derive-next-step.ts`, not a branch
inside it, because the EM's copy is an instruction to whoever will do the work
and does not survive a reader who is not going to. The byline follows the
sentence — the teammate while writing, Lars during review, the EM for the
owner's decisions.

**The settings** live in General, revealed by the Professional radio.

### The run

`TaskRun` (`apps/sprints/models/task_run.py`, `sprints/0035`): task,
agent_slug, state (`queued` → `running` → `succeeded` | `no_change` | `failed`),
conversation, branch, commit_sha, pr_number, message, timestamps. In `sprints`
rather than `ai` because `sprints` already imports `apps.ai.agent_slugs`, a leaf
module; the reverse direction would close a cycle. No step table — see
*Decisions*.

`TaskRunService` (`apps/sprints/services/runs/task_run_service.py`) owns all three
things that have to agree: the row somebody polls, the thread somebody watches,
and the ticket. It refuses at `start` rather than in the worker — teammates off,
no slug, no repository, a run already live — so a run that cannot work fails
where somebody is looking at it. `GET/POST /tasks/<id>/run/`.

**Writing.** `Implementer` (`services/developer/implement/`) cuts the branch,
lets the agent loose in the tree, then stages, commits and pushes. `Repository`
gained `add_branch_worktree`, `stage_all`, `commit` and `push` — pushing by URL
rather than remote name, because a worktree shares its parent's config. The git
half stays on the Django side, so the sidecar never holds a token.

The agent's own `done` is swallowed rather than passed on. `ClaudeCode.watch`
ends its stream with one and `InPlaceMessage.follow` returns at the first it
sees, so letting it through ended the run the moment the agent stopped typing,
with the commit, the push and the pull request still ahead of it and the
generator abandoned where it stood — nothing raised, nothing logged.

**The pull request** is opened as the ticket's owner, not as the App install.
Lars reviews as the install, and GitHub silently degrades both `APPROVE` and
`REQUEST_CHANGES` to a comment on a pull request its own reviewer opened.

**The handover.** A finished run moves the ticket to In review, which is the
only thing that dispatches a review (`TaskService.set_task_status`). Nothing
moves a person's ticket for them — an apprentice moving it is them saying they
are happy with the work — but a teammate has nobody to say it, so a run that
stopped at In progress left the pull request sitting with no one called.
`InReviewGate` still runs, and its refusals stand: the work is pushed either way.

**Spend** settles per model against the run's `UsageScope`, as a review does.

### Still to build

**The fix loop.** A `changes_requested` verdict does not dispatch anything yet.
Needs the cycle cap, and a per-task ceiling that refuses dispatch when the
remaining budget cannot cover another cycle — an uncapped fix loop is an
uncapped bill, which is the stronger reason for the cap than the loop.

**`awaiting_acceptance`**, the two actions, and the sha-scoped verdict.

**Its own queue.** Runs share the `codebase` queue with reviews today, so a run
can sit behind a multi-minute review. `pr-replies` is the precedent for splitting
one off (`infra/docker-compose.yml`).

**Somewhere of its own to run.** A run holds the project's checkout lock for its
whole length, and a second ticket on the same project dies rather than waits.
See `docs/ephemeral-run-sandbox.md`.

---

## The studio

**Its own route**, `pages/task-studio`, not a panel on the ticket. A run
outlives the tab it was started in, and a link to it is what you paste when
somebody else should watch too. The task page keeps the workstrip and the two
CTAs (start a run, open the studio); the studio is where the run is read.

Built on `Page`'s split mode, the same shape the meetings view uses: the flow
takes the content rail at full width and the panel rides beside it, which also
hands the page its close, its resizable panel and its remembered width rather
than growing hand-rolled copies of each.

- **The flow** is a React Flow diagram of the route the ticket takes, each node
  carrying its state off the ticket. Horizontal by default.
- **The panel** has three answers, in order: the node somebody picked, else the
  run's thread, else the ticket. A Run/Ticket switch appears once a run exists.
- **The thread** is `ConversationScreen` over the run's conversation, with
  `hideChrome` and the composer disabled. It becomes a conversation by enabling
  the composer, because the log already lives in one.

**Still to build here:** acceptance (Accept, Request changes, whose note becomes
the fix run's prompt), cancel, and per-node steps under the explanation already
in each node. A project-level view of every run in flight is additive and cheap
once it is wanted.

---

## Not in v1

Resumable runs. A run is atomic: it finishes, fails, or is cancelled. Mid-run
redirection changes the run model substantially and should follow real use.

Also out: more than one agent on a task, agents picking up their own tickets,
agents merging, per-task overrides of either project switch, and parallel runs
within one project.

---

## Phases

0. ~~**The pair, the endpoint and the task UI.**~~ Done — see *Built*.
1. ~~**The run, behind the gate, with no lifecycle change.**~~ Done. Assign to
   agent → branch → PR, and the shipped Lars path takes over untouched.
2. ~~**The studio**, as a read over the run.~~ Done, less acceptance and cancel.
3. **The fix loop**, with the cycle cap and the spend ceiling.
4. **`awaiting_acceptance`**, the two actions, and the sha-scoped verdict.

Phase 1 was the spike, and what it turned up was the sandbox: the sidecar is
built to read, and every layer of it said so. Opening one writing lane through
it is the only structural change the run needed.

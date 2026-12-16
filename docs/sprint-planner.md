# Sprint planner

**Status:** shipped, and gone further than this doc planned — the *proposal*
moved into the checkout too, so both passes now read the code · **Depends on:**
`docs/project-sandbox.md`

Planning a sprint by reading the codebase. `backend/services/developer/planning/`.

---

## Why this exists

Two failures, both structural.

**Nothing in the workflow reads the code.** `SprintTaskDraftingService` gets the
sprint goal and brief. Enrichment gets the sprint name, goal, project, brief and
the draft's title. Neither sees the repository. The only codebase contact is
`snapshot.summary_text`, a prose briefing of an earlier HEAD, one turn upstream
in planning. So a ticket can ask for something already built, something the
codebase cannot support, or something ten times the sprint.

**Enrichment runs one call per task, in isolation.** Each enricher sees one draft
title and the sprint brief — never the other seven tickets. It cannot sequence
them, cannot notice two overlap, cannot say one depends on another. The current
design cannot produce a coherent sprint even in principle, only eight
independently plausible tickets.

One agentic pass over a real checkout fixes both, and deletes the draft/enrich
split with them.

## The rule that shapes everything

`task_brief_template.py` — already the single source of truth for ticket
structure, shared by enrichment and `add_task` — sets the bar:

> You are NOT an engineer. Your brief defines the user / business problem and
> what "done" looks like from the user's perspective — never the implementation.

That stands. **Reading the repository decides scope, sequencing and feasibility.
It never enters the ticket body.** The agent opens files to know what already
exists, how large each piece really is, and what must come first. A ticket naming
a file, a function, a library or an endpoint has failed.

## Three methods, one code path

| Method | Anchor | Writes a brief |
|---|---|---|
| From an agreed brief | `BriefAnchor` | no |
| From a brief on a catalogue feature | `BriefAnchor` + `FeatureAnchor` | no |
| Plan alone | `CompetencyAnchor` | yes |

The only bit that varies is whether the brief is given or produced. A picked
feature is an input to either, not a method — `FeaturePromptBlock` already
models it, and already guarantees a feature means the same thing on Sprint 01 as
on Sprint 04.

`CompetencyAnchor` carries the focus competency and the member's curriculum
position, and it is not optional. An agent planning from the codebase alone will
plan what the code needs — refactors, coverage, dependency bumps. The code says
what is possible; the curriculum says what is next; the sprint is the
intersection.

## Structure

```
planning/
├── planner.py            SprintPlanner — the run, and what it came to
├── config.py             PlanConfig — the turn budget and the task bounds
├── outcome.py            PlanPass — the four ways a run ends
├── plan/
│   ├── plan.py           SprintPlan — the whole answer, and the contract
│   ├── task.py           PlannedTask — one ticket, written not outlined
│   └── evidence.py       Evidence — a file the plan was built on
└── prompts/
    ├── plan.py           PlanPrompt — the blocks, assembled
    ├── grounding.py      GroundingBlock — what reading the repo decides
    ├── ticket.py         TicketBlock — how one ticket reads
    └── anchors/
        ├── anchor.py     Anchor — what a sprint is for, as a block
        ├── brief.py      BriefAnchor
        ├── feature.py    FeatureAnchor
        └── competency.py CompetencyAnchor
```

`plan/` is pydantic, as `review/findings.py` is: `SprintPlan.model_json_schema()`
goes to the agent, `SprintPlan.model_validate()` reads the answer. A contract,
not a parser. Two validators for what a schema cannot express — a domain that
maps to `TaskDomain`, an agent slug that names someone on this team.

`PlannedTask.description` is the full PM brief. It arrives written, so there is
no outline to replace, no `draft` status, and no enrichment.

`Evidence` is files the agent opened and one line each on why they shaped the
plan. It reaches the log and the EM, never a ticket — on a ticket it would be
exactly the implementation leak the bar forbids.

`outcome.py` exists because of what `review/result.py` records: collapsing every
non-success into `None` left a caller unable to tell a branch that had not moved
from an agent that fell over. Planning ends four ways — a plan, a busy checkout,
a run that hit its turn ceiling mid-ticket, a refusal — and whoever pressed Plan
has to be told which.

## Boundaries

**Nothing under `planning/` imports a Django model.** Anchors take rendered text;
the plan returns as pydantic; `apps/ai` writes the rows. The block-assembly layer
stays app-side, where `next_sprint_planning/prompt_builder.py` already lives.

**The write stays outside the sandbox.** `claude-code` mounts `/workspace:ro`, so
it cannot write tasks even by accident. It returns a plan; Django validates and
writes it in one transaction.

## Constraints

**Its own turn budget.** The shared `MAX_TURNS = 32` is sized against reviews,
which the config records as taking ~20. Planning explores *and* emits up to eight
full briefs. The failure mode is a plan truncated mid-ticket, so the budget lives
in `PlanConfig` and the prompt states it.

**It moves to the `codebase` queue.** Two slots, one replica, holding the
checkout lock for the run — so a plan blocks reviews and PR replies on that
project, and overnight planning across projects serialises where it used to fan
out. Today drafting is an ordinary call on the default queue with none of that.

**It couples planning to one provider.** `task_brief_template.py` is explicitly
provider-agnostic — "the same constants drive Claude, DeepSeek, and GPT-4o". The
sidecar is one pinned path. This is a deliberate trade, not an oversight.

**Latency changes shape.** Titles appear in seconds today and the user reviews
drafts before kickoff. A `max`-effort run is ~200s and shows nothing until it
lands. Needs a streaming signal or an accepted wait — not a second LLM phase,
which is the thing being removed.

**Failure granularity is lost.** One ticket failing enrichment today leaves the
other seven usable. One pass is all or nothing, and retry costs a full run.

## What it replaces

`SprintTaskDraftingService`, the whole `apps/ai/enrichment/` package (router, six
role subclasses, prompts, parser), `enrich_task_draft`, `Task.enrichment_error`,
the `task_enriched` / `task_enrichment_failed` events, the `draft → todo`
transition, and `CodebaseStaleness.ensure_studied` — which today blocks planning
synchronously for up to 180s to produce the stale summary this replaces.

`task_brief_template.py` survives and becomes `TicketBlock`'s source. It is
already shared by two paths; this is the third, not a fourth copy.

## Open

- **Cost is unmeasured.** Today: one planning turn, one drafting turn, N calls on
  the provider's *premium* enrichment model. After: one `max`-effort agentic run,
  measured elsewhere at ~$1.44. Which is cheaper is genuinely unknown. Measure on
  a real repo before committing.
- **Does the sprint brief move too?** *Answered: yes, into its own pass.*
  `plan_sprint` + `set_sprint_brief` was a tool-calling turn where a model wrote
  rows and the service queried the database to learn what it had done.
  `SprintProposer` reads the same checkout and returns a name, a goal, a level
  and the brief; `SprintPlanner` then writes the tickets against it. Two passes,
  not one, because the second is written against a brief a human may have
  edited — and a proposal is the thing an apprentice reads and argues with.
- **Does the codebase study survive?** *Answered: no.* Planning was not one of
  its readers so much as its justification, and once both passes read the
  checkout the prose had nobody left. The staleness threshold and the inline
  blocking path went with it. See *The study, and why it went* in
  `docs/project-sandbox.md`.
- **Re-planning.** A sprint that already has tasks needs an explicit answer.
  `ExistingTicket` tells the pass what the sprint already holds so it does not
  duplicate; nothing yet stops a second *proposal* on the same sprint.

## Build order

1. Prototype the prompt and schema against a real repo. **If a run takes ~25
   turns to emit five tickets and truncates on the sixth, the single-pass shape
   is wrong** and this becomes plan-then-write-in-batches. Cheapest thing to
   learn, and it invalidates the rest.
2. `plan/` and `prompts/`, against the prototype's findings.
3. `SprintPlanner` + `ProjectSandboxDev.plan_from_brief()` / `.plan_from_feature()`
   / `.propose_sprint()` / `.write_ticket()`, and later `.propose_brief()`.
4. App-side: anchors' rendered text, validation, the write.
5. Cut over `SprintTaskDraftingService`; delete enrichment.

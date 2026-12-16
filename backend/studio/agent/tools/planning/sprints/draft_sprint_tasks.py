"""`draft_sprint_tasks` — a sprint's tickets, written in one turn.

An agent uses this to write 1-30 finished tasks in a single call.
Each lands in `TaskStatus.TODO` with its full PM brief; there is no
second pass and nothing writes them up afterwards. The name is the
one the agents' prompts have always used and is kept for that reason
— what it does is create, not draft.

Why batched instead of N calls to `add_task`:
  - One LLM turn vs N — much cheaper, much faster.
  - The previous orphaned-`tool_use` bug class (assistant message
    with K tool_use blocks, only some answered) disappears: one
    call, one result, one event.
  - Writing all of them together is what lets one ticket name the
    one it depends on, and keeps two from claiming the same
    acceptance criterion.
"""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.ai.prompts.task_brief_template import compose_brief_guidance
from apps.sprints.models import TaskDomain
from apps.sprints.services import (
    TaskDraftSpec,
    TaskMutationError,
    TaskService,
)

from studio.agent.tools.base import (
    Effect,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.planning.support import AuditActor, SprintLookup, TaskOutline, TaskPayload

__all__ = ['DraftSprintTasksTool']

_MAX_DRAFTS_PER_CALL = 30
_DOMAINS = list(TaskDomain.values)


class DraftSprintTasksTool(StudioTool):
    """Drafts a sprint's tasks in bulk."""

    name: ClassVar[str] = 'draft_sprint_tasks'
    description: ClassVar[str] = (
        'Write 1-30 tasks for a sprint in ONE call, each one finished. '
        'There is no second pass: what you write is the ticket the '
        'engineer opens. Every `description` is the full PM brief '
        '(Context / Outcome / Acceptance criteria, plus Out of scope '
        'and Open questions when they carry real content), in the '
        'template below.\n\n'
        'Use this — not `add_task` — whenever you are planning '
        "a sprint's scope. Reserve `add_task` for adding a "
        'single ticket mid-sprint.\n\n'
        'Write all of them at once, which is what lets you do what a '
        'ticket-at-a-time writer cannot: where one depends on another, '
        'say so in its Context and name the other by title; never let '
        'two tickets claim the same acceptance criterion.\n\n'
        + compose_brief_guidance() + '\n\n'
        'Per-item fields:\n'
        '- `title` (required): the one-line user-facing outcome.\n'
        '- `description` (required): the full brief, in the template '
        '  above. Markdown. No tech.\n'
        '- `priority`: `low` | `medium` | `high`. Defaults to `medium`.\n'
        '- `assignee_user_id` OR `assignee_agent_slug`: optional, not '
        '  both. `assignee_user_id` takes a name, email, id, or `"me"`. '
        '  Omit it to auto-distribute: on a shared project each task '
        '  goes to the best-fit member for its `domain`; on a solo '
        '  project it goes to the apprentice.\n'
        '- `domain` (REQUIRED): one of ' + ', '.join(f'`{d}`' for d in _DOMAINS)
        + '. The lens the ticket is written in. If a task genuinely '
        '  fits no specialty (rare), use `generic` deliberately.\n'
        '- `secondary_domains` (optional): additional `domain` values '
        '  for cross-cutting tickets that genuinely cannot be split. '
        '  Most tasks should be single-domain — if you find yourself '
        '  listing 3+ secondaries, write separate tickets instead. '
        '  Defaults to `[]`.\n'
        '- `motivated_by_note_ids` (optional): ids of apprentice '
        '  notes (from the OPEN NOTES list in the brief) that this '
        '  task directly addresses. Only include ids when the task '
        '  is genuinely the response to the note. Defaults to `[]`.'
    )

    class Arguments(ToolArguments):
        sprint_id: str
        tasks: list[TaskOutline] = Field(min_length=1, max_length=30)

    effect = Effect.WRITE

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        sprint = SprintLookup.sprint_for(ctx, args.sprint_id)
        if sprint is None:
            return ToolResult.refused('sprint_not_found', 'No sprint with that id.')

        specs: list[TaskDraftSpec] = []
        for idx, item in enumerate(args.tasks):
            resolved_id, assignee_error = SprintLookup.assignee_user_id(ctx, item.assignee_user_id)
            if assignee_error:
                return ToolResult.refused(assignee_error.reason, f'Task #{idx + 1}: {assignee_error.message}')
            agent_slug = item.assignee_agent_slug.strip()
            if resolved_id and agent_slug:
                return ToolResult.refused(
                    'validation_error',
                    f'Task #{idx + 1}: provide at most one of '
                    'assignee_user_id or assignee_agent_slug.',
                )
            # `resolved_id` is already a validated member id (or the
            # acting user via "me"), so the int cast can't fail.
            user_id: int | None = int(resolved_id) if resolved_id else None
            # No one named: distribute by fit — solo projects fall back
            # to the apprentice; shared projects hand each task to the
            # best-fit member for its domain (or leave it unassigned).
            if user_id is None and not agent_slug:
                from apps.ai.services.sprint_assignment import SprintPlanningAssigner

                user_id = SprintPlanningAssigner().default_assignee_for(
                    project=ctx.project, domain=item.domain,
                    acting_user=ctx.user, sprint=sprint,
                )
            specs.append(
                TaskDraftSpec(
                    title=item.title,
                    short_description=item.description,
                    priority=item.priority,
                    assignee_user_id=user_id,
                    assignee_agent_slug=agent_slug,
                    domain=item.domain,
                    secondary_domains=tuple(item.secondary_domains),
                    motivated_by_note_ids=tuple(item.motivated_by_note_ids),
                ),
            )
        actor = AuditActor.of(ctx)
        try:
            created = TaskService().bulk_create_tasks(
                actor=actor, sprint=sprint, specs=specs,
            )
        except TaskMutationError as exc:
            return ToolResult.refused('invalid_operation', str(exc))

        return ToolResult.ok(
            count=len(created),
            tasks=[TaskPayload.of(t) for t in created],
        )


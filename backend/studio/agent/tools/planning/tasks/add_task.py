"""`add_task` — a task added: into the sprint plan open in its editor beside the chat, for the team to save, or saved
on a sprint at once."""

from typing import ClassVar

from pydantic import Field

from apps.ai.prompts.task_brief_template import compose_brief_guidance
from apps.sprints.models import TaskDomain, TaskPriority
from apps.sprints.services import TaskMutationError, TaskService
from utils.uuid_text import UuidText

from studio.agent.tools.base import (
    Effect,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.writing.support import PageWrite, SprintPlanPage
from studio.agent.tools.planning.support import AuditActor, DateInput, SprintLookup, TaskPayload

__all__ = ['AddTaskTool']


# The PM-brief quality guidance is shared with the enrichment worker
# (`apps.ai.prompts.task_brief_template`). Every path now reads from
# `apps.ai.prompts.task_brief_template.compose_brief_guidance()` — improve quality in
# one place, both surfaces benefit. See that module's docstring for
# the design rationale.
_TOOL_INTRO: str = (
    'Adds a task. With the sprint plan open in its editor beside the chat, it goes into the plan for the team to '
    'check and save: give it a new short `key`, such as t1, to name it by later, and place it with `after`. '
    'Otherwise it is saved at once on the sprint `sprint_id` names. Task code (e.g. `TXN-001`) is '
    'auto-generated from the sprint code. Assignee is optional — '
    'in `assignee_user_id` put a person reference (name, email, id, or '
    '`"me"` for the person you are talking to) or use '
    '`assignee_agent_slug` for an agent (not both). The backend '
    'resolves and verifies the person is on the project. Omit the '
    'assignee to let it auto-distribute: on a shared project the task '
    'goes to the best-fit member for its `domain`; on a solo project '
    'it goes to the apprentice. `priority` defaults to `medium`.\n\n'
    '`domain` is REQUIRED: pick the PM lens this ticket is written '
    'in (`frontend` / `backend` / `design` / `devops` / `security` / `qa` / '
    '`generic`). Persisted on the row; used by the enricher (when '
    'the ticket is written) and by FE filtering / cohort analytics. '
    'Use `secondary_domains` only for cross-cutting tickets that '
    'genuinely cannot be split — e.g. an observability ticket that '
    'touches backend + devops + qa.\n\n'
    'The `description` field is where the PM work happens. The '
    'shared brief-quality guidance below applies to it verbatim. '
    'Write the brief inline as a markdown string passed under '
    '`description` — no JSON envelope, no fenced block: the tool '
    'argument IS the brief.'
)


class AddTaskTool(StudioTool):
    name: ClassVar[str] = 'add_task'
    description: ClassVar[str] = (
        _TOOL_INTRO + '\n\n' + compose_brief_guidance()
    )
    effect = Effect.WRITE
    #: The parts the plan takes; the rest are saved with a task only.
    plan_parts: ClassVar[tuple[str, ...]] = (
        'key', 'title', 'description', 'priority', 'domain', 'assignee_user_id', 'depends_on', 'after',
    )

    class Arguments(ToolArguments):
        sprint_id: str = Field(default='', description='The sprint to save it on, by its id; left out for the plan open beside the chat.')
        key: str = Field(default='', max_length=64, description='In the plan: a new short key, such as t1, to name it by later.')
        title: str = Field(max_length=200)
        description: str = Field(default='')
        priority: TaskPriority | None = Field(default=None)
        assignee_user_id: str | None = Field(default=None)
        assignee_agent_slug: str | None = Field(default=None)
        due_date: str | None = Field(default=None, json_schema_extra={'format': 'date'})
        domain: TaskDomain
        secondary_domains: list[TaskDomain] | None = Field(default=None)
        depends_on: list[str] | None = Field(default=None, description='In the plan: the keys of the tasks that have to be done first.')
        after: str | None = Field(
            default=None, description='In the plan: the key of the task it comes after, or "start" to put it first; last when left out.',
        )

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        if not args.title.strip():
            return PageWrite.invalid('Give the task a title.')
        user_id, assignee_error = SprintLookup.assignee_user_id(ctx, args.assignee_user_id)
        if assignee_error:
            return assignee_error
        page = SprintPlanPage.open(ctx)
        if page is not None and (not args.sprint_id or UuidText.same(args.sprint_id, str(page.sprint.pk))):
            return self._in_plan(args, user_id, page)
        if not args.sprint_id:
            return ToolResult.refused('no_sprint', 'No sprint plan is open in its editor: name the sprint by its id.')
        sprint = SprintLookup.sprint_for(ctx, args.sprint_id)
        if sprint is None:
            return ToolResult.refused('sprint_not_found', 'No sprint with that id.')
        return self._saved(ctx, args, user_id, sprint)

    def _in_plan(self, args: Arguments, user_id: str | None, page: SprintPlanPage) -> ToolResult:
        if not args.key:
            return PageWrite.invalid('Give the task a new short key, such as t1, to name it by later.')
        if args.key in (args.depends_on or []):
            return PageWrite.invalid('A task cannot wait on itself.')
        if args.after == args.key:
            return PageWrite.invalid('A task cannot come after itself.')
        parts = args.model_dump(mode='json', exclude_unset=True, include=set(self.plan_parts) - {'assignee_user_id'})
        if user_id is not None:
            parts['assignee_user_id'] = int(user_id)
        return PageWrite.of(parts, {'key': 'tasks'}, page.view)

    @staticmethod
    def _saved(ctx: StudioContext, args: Arguments, user_id: str | None, sprint) -> ToolResult:
        agent_slug = (args.assignee_agent_slug or '').strip()
        if user_id and agent_slug:
            return ToolResult.refused(
                'validation_error',
                'Provide at most one of assignee_user_id or assignee_agent_slug.',
            )
        # No one named: distribute by fit. Solo projects fall back to
        # the apprentice; shared projects hand the task to the best-fit
        # member for its domain (or leave it unassigned).
        if not user_id and not agent_slug:
            from apps.ai.services.sprint_assignment import SprintPlanningAssigner

            assignee = SprintPlanningAssigner().default_assignee_for(
                project=ctx.project, domain=args.domain,
                acting_user=ctx.user, sprint=sprint,
            )
            user_id = str(assignee) if assignee is not None else None

        try:
            task = TaskService().create_task(
                actor=AuditActor.of(ctx),
                sprint=sprint,
                title=args.title,
                description=args.description,
                priority=args.priority or TaskPriority.MEDIUM,
                assignee_user_id=user_id,
                assignee_agent_slug=agent_slug,
                due_date=DateInput.parse(args.due_date),
                domain=args.domain,
                secondary_domains=args.secondary_domains or [],
            )
        except TaskMutationError as exc:
            return ToolResult.refused('invalid_operation', str(exc))
        return ToolResult.ok(task=TaskPayload.of(task))

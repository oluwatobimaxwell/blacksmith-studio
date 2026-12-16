"""`update_task` — a task changed: only the parts given. The task open in its editor, or a task in the sprint plan open
in its editor, is written into the page for the team to save; another is saved at once."""

from typing import ClassVar

from pydantic import Field

from apps.ai.prompts.task_brief_template import TASK_BRIEF_TEMPLATE
from apps.sprints.models import TaskDomain, TaskPriority
from apps.sprints.services import TaskMutationError, TaskService
from utils.uuid_text import UuidText

from studio.agent.tools.base import (
    Clearable,
    Effect,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.writing.support import PageWrite, SprintPlanPage, TaskPage
from studio.agent.tools.planning.support import AuditActor, DateInput, SprintLookup, TaskPayload

__all__ = ['UpdateTaskTool']


class UpdateTaskTool(StudioTool):
    name: ClassVar[str] = 'update_task'
    description: ClassVar[str] = (
        'Changes a task: only the parts you give, the others kept. The task open in its editor beside the chat is '
        'written into the page for the team to check and save, as is a task in the sprint plan open in its editor, '
        'named by its id or the key you gave it. Any other task, named by its id, is saved at once; who it is for, what '
        'it waits on and its place in a plan are changed only in an open editor (`assign_task` gives a saved task to '
        "someone). `clear_due_date: true` wipes the date; `clear_github: true` wipes branch + PR number + PR url "
        'together.\n\n'
        '## Updating `description` — hold the bar\n\n'
        'When updating `description`, hold the same PM-brief quality '
        'bar as `add_task`. The `## Context` section is '
        'non-negotiable; never strip it when editing. The '
        '`description` field REPLACES the existing value (it does '
        'not append), so always pass the full new brief, not a '
        'delta. Pull the current description with `read_task` first '
        'if you are sharpening an existing one rather than '
        'rewriting from scratch.\n\n'
        + TASK_BRIEF_TEMPLATE
    )
    effect = Effect.WRITE
    #: Where on the task's page each part lands, in the order the page reads.
    task_sections: ClassVar[dict[str, str]] = {
        'title': 'heading', 'priority': 'heading', 'domain': 'heading', 'assignee_user_id': 'heading',
        'description': 'description', 'depends_on': 'links',
    }
    #: The parts a task in the sprint plan takes.
    plan_parts: ClassVar[frozenset[str]] = frozenset({
        'title', 'description', 'priority', 'domain', 'assignee_user_id', 'depends_on', 'after',
    })
    #: The parts only an open editor takes.
    page_only: ClassVar[frozenset[str]] = frozenset({'assignee_user_id', 'depends_on', 'after'})

    class Arguments(ToolArguments):
        task_id: str = Field(
            default='',
            description="The task, by its id; in the sprint plan open beside the chat, its id or the key you gave it. Left "
            'out for the task open in its editor.',
        )
        title: str | None = Field(default=None, max_length=200)
        description: str | None = Field(default=None)
        priority: TaskPriority | None = Field(default=None)
        domain: TaskDomain | None = Field(default=None)
        assignee_user_id: str | None = Clearable(
            description='In an open editor: who it is for, as a name, an email, an id or "me"; null to leave it unassigned.',
        )
        depends_on: list[str] | None = Field(
            default=None,
            description='In an open editor: the tasks that have to be done first, by their ids (or keys in the plan). '
            'The list replaces what is there; an empty one means it waits on nothing.',
        )
        after: str | None = Field(
            default=None, description='In the sprint plan: the key of the task it comes after, or "start" to put it first.',
        )
        due_date: str | None = Field(default=None, json_schema_extra={'format': 'date'})
        clear_due_date: bool = False
        github_branch: str | None = Field(default=None, max_length=200)
        github_pr_number: int | None = Field(default=None, ge=1)
        github_pr_url: str | None = Field(default=None, json_schema_extra={'format': 'uri'})
        clear_github: bool = False
        secondary_domains: list[TaskDomain] | None = Field(default=None)

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        given = args.model_fields_set - {'task_id'}
        if not given:
            return ToolResult.refused('bad_arguments', 'Give the parts of the task to change.')
        if 'title' in given and not (args.title or '').strip():
            return PageWrite.invalid('Give the task a title.')
        if 'description' in given and not (args.description or '').strip():
            return PageWrite.invalid('Write the description.')
        task_page = TaskPage.open(ctx)
        if task_page is not None and self._is_open_task(args.task_id, task_page):
            return self._on_task_page(ctx, args, task_page)
        plan_page = SprintPlanPage.open(ctx)
        if plan_page is not None and args.task_id:
            return self._in_plan(ctx, args, plan_page)
        if not args.task_id:
            return ToolResult.refused('no_task', 'No task is open in its editor: name the task by its id.')
        if given & self.page_only:
            return PageWrite.invalid(
                'Who a saved task is for is changed with `assign_task`; what it waits on and its place only in an open editor.',
            )
        return self._saved(ctx, args)

    @staticmethod
    def _is_open_task(task_id: str, page: TaskPage) -> bool:
        return not task_id or (page.task is not None and UuidText.same(task_id, str(page.task.pk)))

    def _on_task_page(self, ctx: StudioContext, args: Arguments, page: TaskPage) -> ToolResult:
        parts = self._parts(ctx, args, set(self.task_sections))
        if isinstance(parts, ToolResult):
            return parts
        waits_on = parts.get('depends_on') or []
        if page.task is not None and str(page.task.pk) in waits_on:
            return PageWrite.invalid('A task cannot wait on itself.')
        on_sprint = {str(pk) for pk in page.sprint.tasks.values_list('pk', flat=True)}
        if any(each not in on_sprint for each in waits_on):
            return PageWrite.invalid('Name only tasks on this sprint, by the ids listed for you.')
        return PageWrite.of(parts, self.task_sections, page.view)

    def _in_plan(self, ctx: StudioContext, args: Arguments, page: SprintPlanPage) -> ToolResult:
        if args.task_id in (args.depends_on or []):
            return PageWrite.invalid('A task cannot wait on itself.')
        if args.after == args.task_id:
            return PageWrite.invalid('A task cannot come after itself.')
        parts = self._parts(ctx, args, set(self.plan_parts))
        if isinstance(parts, ToolResult):
            return parts
        return PageWrite.of({'key': args.task_id, **parts}, {'key': 'tasks'}, page.view)

    @staticmethod
    def _parts(ctx: StudioContext, args: Arguments, allowed: set[str]) -> dict | ToolResult:
        """The parts given that the page takes, with who it is for as their id: null when it is to be nobody's."""
        parts = args.model_dump(mode='json', include=(args.model_fields_set & allowed) - {'assignee_user_id'})
        if 'assignee_user_id' in args.model_fields_set and 'assignee_user_id' in allowed:
            user_id, refusal = SprintLookup.assignee_user_id(ctx, args.assignee_user_id)
            if refusal:
                return refusal
            parts['assignee_user_id'] = int(user_id) if user_id is not None else None
        return parts

    @staticmethod
    def _saved(ctx: StudioContext, args: Arguments) -> ToolResult:
        task = SprintLookup.task_for(ctx, args.task_id)
        if task is None:
            return ToolResult.refused('task_not_found', 'No task with that id.')
        try:
            updated = TaskService().update_task(
                actor=AuditActor.of(ctx), task=task,
                title=args.title,
                description=args.description,
                priority=args.priority,
                due_date=DateInput.parse(args.due_date),
                clear_due_date=args.clear_due_date,
                github_branch=args.github_branch,
                github_pr_number=args.github_pr_number,
                github_pr_url=args.github_pr_url,
                clear_github=args.clear_github,
                domain=args.domain,
                secondary_domains=args.secondary_domains,
            )
        except TaskMutationError as exc:
            return ToolResult.refused('invalid_operation', str(exc))
        return ToolResult.ok(task=TaskPayload.of(updated))

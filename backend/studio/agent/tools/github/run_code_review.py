"""`run_code_review` — dispatch a PR review to run in the background.

Queues the pass and returns immediately, so the chat turn isn't held
for the minutes the reading takes. The apprentice (or the reviewer, calling
`read_pr_status`) sees the outcome once the worker finishes and the
review lands on GitHub.

Either argument works, but both arrive at the same place: the review
judges a change against the ticket it was meant to deliver, so a bare
pull request number is resolved to its task and refused if it has
none.
"""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import (
    Effect,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)

__all__ = ['RunCodeReviewTool']


class RunCodeReviewTool(StudioTool):
    name: ClassVar[str] = 'run_code_review'
    description: ClassVar[str] = (
        'Kick off a code review on a PR. Provide either `pr_number` '
        'or `task_id` (either resolves to the same task); a task not yet '
        'in review moves to In review. Runs in the '
        'background and takes a few minutes — call `read_pr_status` '
        'later to see the outcome. Findings land on the PR itself as '
        'inline GitHub comments.'
    )
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        pr_number: int | None = None
        task_id: str | None = None

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        # Imported here: the review service reaches the Experience staff agent, which offers this tool.
        from apps.github.services.code_review import ReviewTarget
        from apps.sprints.services import ActorContext, TaskMutationError, TaskService

        project = ctx.project
        if not project.github_installation_id:
            return ToolResult.refused(
                'app_not_installed',
                'The Blacksmith App is not installed on this project '
                'yet. Install the App and retry.',
            )
        if args.pr_number is None and not args.task_id:
            return ToolResult.refused('missing_argument', 'Provide either `pr_number` or `task_id`.')
        if args.pr_number is None:
            task = ReviewTarget.for_task(args.task_id, project_id=project.id)
            if task is None:
                return ToolResult.refused(
                    'no_pr_on_task',
                    'No task with that id on this project, or it has no '
                    'PR linked yet.',
                )
        else:
            task = ReviewTarget.for_pull_request(project.id, args.pr_number)
            if task is None:
                return ToolResult.refused(
                    'no_task_for_pr',
                    'No task on this project is linked to that PR, so '
                    'there is no ticket to review it against.',
                )
        pr_number = int(task.github_pr_number)
        try:
            TaskService().trigger_pr_review(actor=ActorContext(user=ctx.user), task=task)
        except TaskMutationError as refused:
            return ToolResult.refused('review_refused', str(refused))
        return ToolResult.ok(
            status='started',
            pr_number=pr_number,
            task_id=str(task.pk),
            pr_url=f'https://github.com/{project.repo_full_name}/pull/{pr_number}',
            message=(
                'Review queued. It reads the repository rather than a '
                'diff, so give it a few minutes — call `read_pr_status` '
                'after a beat to see when findings land.'
            ),
        )

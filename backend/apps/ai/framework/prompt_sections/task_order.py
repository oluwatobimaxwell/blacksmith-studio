"""Section that tells the agent how a blueprint project's tasks open."""

from __future__ import annotations

from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections.base import PromptSection


class TaskOrderSection(PromptSection):
    """On a blueprint project sprints and tickets open in order. The agent
    needs the rule to point a developer at the right ticket."""

    def render(self, ctx: AgentContext) -> str:
        project = ctx.project
        if project is None or not project.is_blueprint_project:
            return ''
        return '\n'.join([
            'TASK ORDER',
            'This project builds a blueprint, so sprints and tickets open in '
            'order. A sprint opens once every sprint before it is done. A '
            'ticket at To do opens once its sprint is open, its assignee\'s '
            'earlier tickets in the sprint are done, and any ticket it depends '
            'on is done. A locked ticket (`is_locked`) cannot be started, given '
            'a branch or opened as a pull request. Staff can unlock one early '
            'for someone who is stuck.',
            *self._current_lines(ctx),
            '- When they ask what is next, name their current ticket. Never '
            'point them at a locked one.',
        ])

    @staticmethod
    def _current_lines(ctx: AgentContext) -> list[str]:
        from apps.sprints.models import ORDER_SETTLED_STATUSES, Sprint, SprintStatus, Task

        lines = []
        for sprint in Sprint.objects.filter(project=ctx.project, status=SprintStatus.ACTIVE).order_by('number'):
            current = (
                Task.objects.filter(sprint=sprint, assignee_user=ctx.user)
                .exclude(status__in=ORDER_SETTLED_STATUSES)
                .order_by('order', 'created_at')
                .first()
            )
            if current is not None and not current.is_locked:
                lines.append(
                    f'- The current ticket of the person you are talking to in '
                    f'{sprint.code}: {current.code} "{current.title}" (task_id: {current.id}).',
                )
        return lines

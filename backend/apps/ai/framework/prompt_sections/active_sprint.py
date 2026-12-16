"""Section that puts the project's running sprint in front of the agent.

"What should I work on next?" is the commonest question in a project,
and every agent used to answer it the same way: a round trip to
`read_active_sprint`, then another to `read_sprint` for the tickets,
before saying a word. Each round is a full model call, so the board
cost seconds on every turn that touched it. Read here, the board is
already in the prompt and the answer is one call.

Only the board's tickets are listed, by title, with who holds them and
their ids. A ticket's brief stays behind `read_task`: listing bodies
would crowd the instructions underneath, and most answers need only
which tickets exist and where they stand.
"""

from __future__ import annotations

from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections.base import (
    SPRINT_GOAL_CHARS,
    PromptSection,
    prompt_excerpt,
    sprint_window,
    user_first_name,
)

#: Enough for a full sprint's board without letting a runaway one take
#: over the prompt.
_MAX_TICKETS = 25


class ActiveSprintSection(PromptSection):
    def render(self, ctx: AgentContext) -> str:
        from apps.sprints.models import Sprint, SprintStatus

        if ctx.project is None:
            return ''
        sprints = list(
            Sprint.objects.filter(project=ctx.project, status=SprintStatus.ACTIVE).order_by('number'),
        )
        if not sprints:
            return ''
        return '\n'.join([
            'ACTIVE SPRINT',
            'The board as it stood when this message arrived. Answer '
            'from it rather than calling `read_active_sprint` or '
            '`read_sprint`; call `read_task` when you need a ticket\'s '
            'brief. A ticket you change during this turn is newer in '
            'the tool result than here.',
            *(line for sprint in sprints for line in self._sprint_lines(sprint, ctx)),
        ])

    def _sprint_lines(self, sprint, ctx: AgentContext) -> list[str]:
        from apps.sprints.models import BOARD_STATUSES, CLOSED_STATUSES

        tickets = list(
            sprint.tasks.filter(status__in=BOARD_STATUSES).exclude(status__in=CLOSED_STATUSES)
            .select_related('assignee_user')[: _MAX_TICKETS + 1],
        )
        done = sprint.task_stats()['completed']
        lines = [
            f'- Sprint {sprint.code}: "{sprint.name}" (sprint_id: {sprint.id}). '
            f'{sprint_window(sprint)}. {done} done.',
        ]
        goal = (sprint.goal or '').strip()
        if goal:
            lines.append(f'  Goal: {prompt_excerpt(goal, SPRINT_GOAL_CHARS)}')
        if not tickets:
            lines.append('  Nothing left open on the board.')
        lines.extend(self._ticket_line(task, ctx) for task in tickets[:_MAX_TICKETS])
        if len(tickets) > _MAX_TICKETS:
            lines.append('  - … more open tickets; call `read_tasks` to see them all.')
        return lines

    def _ticket_line(self, task, ctx: AgentContext) -> str:
        code = f'{task.code} ' if task.code else ''
        return (
            f'  - {code}"{task.title}": {task.get_status_display().lower()}{", locked" if task.is_locked else ""}, '
            f'{self._holder(task, ctx)} (task_id: {task.id})'
        )

    @staticmethod
    def _holder(task, ctx: AgentContext) -> str:
        from apps.ai.framework.runner.history_serializer import PersonaLabel

        assignee = task.assignee
        if assignee.is_user:
            if assignee.user.pk == ctx.user.pk:
                return 'assigned to the person you are talking to'
            return f'assigned to {user_first_name(assignee.user)}'
        if assignee.is_agent:
            return f'assigned to {PersonaLabel.for_slug(assignee.agent_slug)}'
        return 'unassigned'

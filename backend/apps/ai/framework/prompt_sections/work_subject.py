"""Section that tells an agent which piece of work a thread is about.

A conversation opened from a sprint page is scoped to that sprint —
`Conversation.sprint` — and one opened from a task to that task. The
row said so; the agent did not. An apprentice asking "what should I
pick up next?" in the sprint panel was talking to an EM who had no idea
which sprint they meant, and who then either asked, or guessed from
whatever the project-wide tools happened to return.

The ids matter as much as the prose. Without them the agent has to
search for the sprint it is already looking at before it can call a
single tool on it, and a wrong guess there is a tool call against
someone else's sprint.
"""

from __future__ import annotations

from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections.base import SPRINT_GOAL_CHARS, PromptSection, prompt_excerpt, sprint_window

#: Ticket bodies are written for humans and run long. Enough to know
#: what the work is, not so much that it crowds out the instructions
#: underneath.
_DESCRIPTION_CHARS = 600


class WorkSubjectSection(PromptSection):
    """What this thread is about, when it is about one piece of work.

    Silent on every ordinary conversation — a DM, a channel, a call —
    so the only threads that carry it are the ones that were opened
    from a sprint or a task.
    """

    def render(self, ctx: AgentContext) -> str:
        convo = ctx.conversation
        if convo is None:
            return ''
        if convo.task_id:
            return self._task_block(convo)
        if convo.sprint_id:
            return self._sprint_block(convo)
        return ''

    def _sprint_block(self, convo) -> str:
        sprint = convo.sprint
        if sprint is None:
            return ''
        counts = sprint.task_stats()
        lines = [
            'WHAT THIS THREAD IS ABOUT',
            f'- This conversation is about sprint {sprint.code} — '
            f'"{sprint.name}". Every question here is about that sprint '
            'unless the user plainly says otherwise.',
            f'- sprint_id: {sprint.id} — pass this to your sprint and '
            'task tools rather than searching for it, and never ask the '
            'user which sprint they mean.',
            f'- Status: {sprint.status}. {sprint_window(sprint)}.',
        ]
        goal = (sprint.goal or '').strip()
        if goal:
            lines.append(f'- Goal: {prompt_excerpt(goal, SPRINT_GOAL_CHARS)}')
        if counts:
            lines.append(
                '- Tasks: '
                + ', '.join(f'{n} {label}' for label, n in counts.items() if n),
            )
        lines.append(
            '- The user is looking at this sprint while they talk to '
            'you. Answer about the work in front of them; read its '
            'tasks before saying what to do next.',
        )
        return '\n'.join(lines)

    def _task_block(self, convo) -> str:
        task = convo.task
        if task is None:
            return ''
        sprint = task.sprint
        label = task.code or task.title
        lines = [
            'WHAT THIS THREAD IS ABOUT',
            f'- This conversation is about task {label} — '
            f'"{task.title}". Every question here is about that task '
            'unless the user plainly says otherwise.',
            f'- task_id: {task.id} — pass this to your task tools '
            'rather than searching for it, and never ask the user '
            'which task they mean.',
            f'- Status: {task.status}.',
        ]
        if sprint is not None:
            lines.append(
                f'- It belongs to sprint {sprint.code} — "{sprint.name}" '
                f'(sprint_id: {sprint.id}).',
            )
        description = (task.description or '').strip()
        if description:
            lines.append(
                f'- The ticket says: '
                f'{prompt_excerpt(description, _DESCRIPTION_CHARS)}',
            )
        lines.append(
            '- The user is looking at this task while they talk to '
            'you. Answer about it specifically rather than about the '
            'sprint at large.',
        )
        return '\n'.join(lines)

"""`Handoff` — what a chat turn needs before it hands work to the sandbox (a question, a ticket), and how the agent
speaks about it afterwards."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.projects.services.codebase_locator import CodebaseLocator

from studio.agent.tools.base import ToolResult

if TYPE_CHECKING:
    from studio.agent.tools.base import StudioContext

__all__ = ['Handoff']


class Handoff:
    VOICE = (
        'Speak as though you are reading the code yourself: never mention '
        'another agent, a tool, a lookup or a system, because to the user '
        'there is only you.'
    )

    @staticmethod
    def refusal(ctx: StudioContext) -> ToolResult | None:
        """The cheap preconditions: a thread to post the follow-up into, and a repository that could be read at all.

        Whether the repository is cloned is deliberately not among them: the job runs where the workspace is writable
        and will clone it if it has to, so refusing on that would turn a slow first answer into no answer."""
        if ctx.conversation is None:
            return ToolResult.refused('no_conversation', 'There is no thread to post a follow-up into.')
        unusable = CodebaseLocator.unusable(ctx.project)
        return ToolResult.refused(unusable.reason, unusable.message) if unusable is not None else None

    @staticmethod
    def task_kwargs(ctx: StudioContext) -> dict[str, Any]:
        """The ids a hand-off task needs to find its way back: the thread to post into, the project to read, and who
        asked. `refusal` is checked first, so the thread and project are present."""
        return {
            'conversation_id': str(ctx.conversation.id),
            'project_id': str(ctx.project.id),
            'run_id': str(ctx.run.id) if ctx.run else '',
            'user_id': ctx.user.pk if ctx.user else None,
        }

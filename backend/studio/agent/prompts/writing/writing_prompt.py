"""`WritingPrompt` — what a plain chat's prompt adds while its latest message came from an editor the agent writes in:
how to write what is open there, and what it is as last saved."""

from __future__ import annotations

from studio.agent.tools.writing.support import WritingView

from studio.agent.prompts.writing.sprint_writing_prompt import SprintWritingPrompt
from studio.agent.prompts.writing.task_writing_prompt import TaskWritingPrompt

__all__ = ['WritingPrompt']

_BY_KIND = {
    WritingView.TASK: TaskWritingPrompt(),
    WritingView.SPRINT: SprintWritingPrompt(),
}


class WritingPrompt:
    @staticmethod
    def section(ctx) -> str:
        """'' when the latest message came from no editor, or what it names is not on the project."""
        view = WritingView.of(ctx)
        if view is None or ctx.project is None:
            return ''
        return _BY_KIND[view['kind']].for_view(ctx, view)

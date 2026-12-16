"""`WritingView` — the editor the person's latest message in a plain chat was sent from, when it was one the agent
writes in: a task or a sprint plan. Each kind is its page view's."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.ai.models import ConversationKind
from apps.sprints.services.page_views.sprint_writing_page import SprintWritingPage
from apps.sprints.services.page_views.task_writing_page import TaskWritingPage

if TYPE_CHECKING:
    from studio.agent.tools.base import StudioContext

__all__ = ['WritingView']


class WritingView:
    TASK = TaskWritingPage.kind
    SPRINT = SprintWritingPage.kind
    KINDS = frozenset({TASK, SPRINT})

    @staticmethod
    def of(ctx: StudioContext) -> dict[str, Any] | None:
        """The view of the person's latest message, when it names an editor; None otherwise, or outside a plain chat."""
        if ctx.conversation is None or ctx.conversation.kind != ConversationKind.PROJECT_CHAT:
            return None
        view = ctx.latest_view
        return view if view.get('kind') in WritingView.KINDS else None

    @staticmethod
    def of_kind(ctx: StudioContext, kind: str) -> dict[str, Any] | None:
        """The view of the person's latest message, when it names an editor of this kind."""
        view = WritingView.of(ctx)
        return view if view and view['kind'] == kind else None

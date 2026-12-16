"""`SprintPlanPage` — the sprint plan open in its editor beside the chat, when the person's latest message was sent from
one."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, NamedTuple

from apps.sprints.models import Sprint

from studio.agent.tools.writing.support.writing_view import WritingView

if TYPE_CHECKING:
    from studio.agent.tools.base import StudioContext

__all__ = ['SprintPlanPage']


class SprintPlanPage(NamedTuple):
    view: dict[str, Any]
    sprint: Sprint

    @classmethod
    def open(cls, ctx: StudioContext) -> SprintPlanPage | None:
        view = WritingView.of_kind(ctx, WritingView.SPRINT)
        sprint = Sprint.of_project(ctx.project, view.get('sprint')) if view is not None else None
        return cls(view, sprint) if sprint is not None else None

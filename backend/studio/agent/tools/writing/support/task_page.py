"""`TaskPage` — the task open in its editor beside the chat, when the person's latest message was sent from one: a saved
task, or a new one on its sprint."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, NamedTuple

from apps.sprints.models import Sprint, Task
from apps.sprints.services.page_views.task_writing_page import TaskWritingPage

from studio.agent.tools.writing.support.writing_view import WritingView

if TYPE_CHECKING:
    from studio.agent.tools.base import StudioContext

__all__ = ['TaskPage']


class TaskPage(NamedTuple):
    view: dict[str, Any]
    sprint: Sprint
    #: None for a task not saved yet.
    task: Task | None

    @classmethod
    def open(cls, ctx: StudioContext) -> TaskPage | None:
        view = WritingView.of_kind(ctx, WritingView.TASK)
        opened = TaskWritingPage.open(ctx.project, view) if view is not None else None
        return cls(view, *opened) if opened is not None else None

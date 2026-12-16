"""`TaskChangeCard` — a task tool that writes into the editor open beside the chat or saves: the write for the page, and
the tasks it saved for the thread's task card."""

from __future__ import annotations

from typing import Any

from apps.ai.framework.runner.document_write_card import DocumentWriteCard
from apps.ai.framework.runner.tasks_card import TasksCard

__all__ = ['TaskChangeCard']


class TaskChangeCard:
    def __call__(self, result: dict[str, Any]) -> dict[str, Any]:
        return {**TasksCard()(result), **DocumentWriteCard()(result)}

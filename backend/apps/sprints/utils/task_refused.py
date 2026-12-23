"""`TaskRefused` — a refused change to a ticket's work, as the API answers it: its status and its details."""

from __future__ import annotations

from typing import TYPE_CHECKING

from rest_framework.exceptions import APIException

if TYPE_CHECKING:
    from apps.sprints.services import TaskMutationError

__all__ = ['TaskRefused']


class TaskRefused(APIException):
    def __init__(self, refusal: TaskMutationError) -> None:
        super().__init__(refusal.said)
        self.status_code = refusal.STATUS
        self.detail = refusal.detail()

"""`AccountExitFeedback` — why someone left, kept apart from who they were."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.users.models.leave_reason import LeaveReason

__all__ = ['AccountExitFeedback']

#: Long enough for a paragraph, short enough to read in a list.
MAX_DETAILS_LENGTH = 2000


class AccountExitFeedback(BaseModel):
    """No link to the account, so it outlives the erasure and names nobody."""

    reason = models.CharField(max_length=32, choices=LeaveReason.choices)
    details = models.TextField(max_length=MAX_DETAILS_LENGTH, blank=True, default='')

    def __str__(self) -> str:
        return f'AccountExitFeedback({self.reason})'

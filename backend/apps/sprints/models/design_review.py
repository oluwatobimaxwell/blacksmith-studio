"""`DesignReview` — one person's verdict on how a ticket's change looks."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.sprints.models.task import Task

__all__ = ['DesignReview', 'DesignReviewResult']


class DesignReviewResult(models.TextChoices):
    APPROVED = 'approved', 'Approved'
    CHANGES_REQUESTED = 'changes_requested', 'Changes requested'


class DesignReview(BaseModel):
    """Every verdict is kept, newest first: the ticket stores the latest, the history is the record."""

    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='design_reviews', null=True, blank=True)
    #: Or the project session's, for a chat about no ticket: one of the two is set.
    session = models.ForeignKey(
        'sprints.ProjectSession', on_delete=models.CASCADE, related_name='design_reviews', null=True, blank=True,
    )
    result = models.CharField(max_length=20, choices=DesignReviewResult.choices)
    #: What to change, for a request; anything worth saying, for an approval.
    note = models.TextField(blank=True, default='')
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='+',
    )

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['task', '-created_at'])]

    def __str__(self) -> str:
        return f'{self.task_id}: {self.result}'

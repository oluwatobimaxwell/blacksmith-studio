"""`QaCaseMark` — one time a test case was marked, or cleared by a new round."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.sprints.models.qa_case import QaCase, QaCaseResult
from apps.sprints.models.task_run import TaskRun

__all__ = ['QaCaseMark']


class QaCaseMark(BaseModel):
    """A case's history: who marked it what, and when. A QA round that cleared
    the result after the code changed is kept too, as `cleared_by`, so an
    earlier pass does not read as standing."""

    case = models.ForeignKey(QaCase, on_delete=models.CASCADE, related_name='marks')
    result = models.CharField(max_length=8, choices=QaCaseResult.choices)
    note = models.TextField(blank=True, default='')
    marked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='+',
    )
    marked_by_agent_slug = models.CharField(max_length=64, blank=True, default='')
    cleared_by = models.ForeignKey(
        TaskRun, null=True, blank=True, on_delete=models.SET_NULL, related_name='+',
    )

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['case', '-created_at'])]

    def __str__(self) -> str:
        return f'{self.case_id}: {self.result}'

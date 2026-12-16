"""`QaEvidence` — a file showing how a test case failed."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.sprints.models.qa_case import QaCase
from apps.sprints.models.qa_case_mark import QaCaseMark

__all__ = ['QaEvidence']


def _evidence_path(instance: 'QaEvidence', filename: str) -> str:
    return f'qa-evidence/{instance.case.task_id}/{instance.case_id}/{filename}'


class QaEvidence(BaseModel):
    """A screenshot, recording or log attached when marking a case, failed or
    passed. Kept for good: `mark` is the mark it came with, so the history
    keeps its proof after the result changes."""

    case = models.ForeignKey(QaCase, on_delete=models.CASCADE, related_name='evidence')
    mark = models.ForeignKey(QaCaseMark, null=True, blank=True, on_delete=models.CASCADE, related_name='evidence')
    #: The bucket key, which carries the original file name: as long as the other uploaded files allow.
    file = models.FileField(upload_to=_evidence_path, max_length=512)
    original_name = models.CharField(max_length=255)
    content_type = models.CharField(max_length=128, blank=True, default='')
    size = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['created_at']

    def __str__(self) -> str:
        return self.original_name

"""`HiddenDiscipline` — a built-in discipline a workspace does not use, so it is not offered there."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

__all__ = ['HiddenDiscipline']


class HiddenDiscipline(BaseModel):
    organization = models.ForeignKey('organizations.Organization', on_delete=models.CASCADE, related_name='hidden_disciplines')
    key = models.CharField(max_length=32)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['organization', 'key'], name='hidden_discipline_once_per_workspace'),
        ]

    def __str__(self) -> str:
        return self.key

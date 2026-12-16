"""`CustomDiscipline` — a discipline a workspace's admins made for their people, offered beside the built-in ones."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

__all__ = ['CustomDiscipline']


class CustomDiscipline(BaseModel):
    organization = models.ForeignKey('organizations.Organization', on_delete=models.CASCADE, related_name='custom_disciplines')
    #: What a membership keeps: made once, never shown, so renaming the discipline changes nothing held.
    key = models.CharField(max_length=32)
    label = models.CharField(max_length=60)
    description = models.CharField(max_length=160, blank=True, default='')
    #: The engineering focus the discipline counts as; blank for a discipline whose work is not the code.
    focus = models.CharField(max_length=32, blank=True, default='')

    class Meta:
        ordering = ['created_at']
        constraints = [
            models.UniqueConstraint(fields=['organization', 'key'], name='custom_discipline_key_once_per_workspace'),
        ]

    def __str__(self) -> str:
        return self.label

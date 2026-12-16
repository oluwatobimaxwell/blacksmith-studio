"""`InvitedProject` — a project a workspace invite puts the invitee on when they accept it."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

__all__ = ['InvitedProject']


class InvitedProject(BaseModel):
    enrollment = models.ForeignKey('organizations.Enrollment', on_delete=models.CASCADE, related_name='invited_projects')
    project = models.ForeignKey('projects.Project', on_delete=models.CASCADE, related_name='invited_members')

    class Meta:
        ordering = ['created_at']
        constraints = [
            models.UniqueConstraint(fields=['enrollment', 'project'], name='invited_project_once_per_invite'),
        ]

    def __str__(self) -> str:
        return f'{self.enrollment_id} → {self.project_id}'

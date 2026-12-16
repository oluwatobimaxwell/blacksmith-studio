"""`SecurityScan` — one scan of a project's code: what started it, how it went, what it found."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.security.enums import ScanStatus, ScanTrigger

__all__ = ['SecurityScan']


class SecurityScan(BaseModel):
    project = models.ForeignKey('projects.Project', on_delete=models.CASCADE, related_name='security_scans')
    trigger = models.CharField(max_length=16, choices=ScanTrigger.choices)
    status = models.CharField(max_length=16, choices=ScanStatus.choices, default=ScanStatus.QUEUED)
    #: The default branch's commit the scan read.
    commit_sha = models.CharField(max_length=40, blank=True, default='')
    #: Each tool and its version, as the scanner image says: `{"osv-scanner": "2.7.1"}`.
    tool_versions = models.JSONField(default=dict, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    #: What it found new, saw again and no longer saw: `{"new": 2, "seen": 5, "fixed": 1}`.
    counts = models.JSONField(default=dict, blank=True)
    #: The places in the repository it walked, as `ProjectMap` lays them out: its areas, their file counts and the
    #: package and configuration files in each.
    project_map = models.JSONField(default=dict, blank=True)
    #: Why it failed, in words for the project's people.
    message = models.CharField(max_length=300, blank=True, default='')

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['project', '-created_at'])]

    def __str__(self) -> str:
        return f'{self.trigger} scan of {self.project_id} ({self.status})'

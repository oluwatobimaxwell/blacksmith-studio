"""`SecurityFinding` — one problem a scan found, kept across scans by its fingerprint."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.security.enums import FindingKind, FindingStatus, Severity

__all__ = ['SecurityFinding']


class SecurityFinding(BaseModel):
    """Seen again, it keeps its history; no longer seen, it is fixed by the scan that stopped seeing it. Never holds a
    secret's value: the secrets scanner's report is redacted before it leaves the sandbox."""

    project = models.ForeignKey('projects.Project', on_delete=models.CASCADE, related_name='security_findings')
    #: The same problem in the same place, whatever scan sees it: tool, rule and location, hashed.
    fingerprint = models.CharField(max_length=64)
    kind = models.CharField(max_length=16, choices=FindingKind.choices)
    tool = models.CharField(max_length=40)
    #: The tool's rule or advisory: `GHSA-xpfp-f569-q3p2`, `aws-access-token`.
    rule = models.CharField(max_length=200)
    severity = models.CharField(max_length=16, choices=Severity.choices)
    status = models.CharField(max_length=16, choices=FindingStatus.choices, default=FindingStatus.OPEN)
    title = models.CharField(max_length=300)
    description = models.TextField(blank=True, default='')
    #: Where it is: `{"path", "line"}` for a secret, `{"path", "package", "version", "ecosystem", "fixed_in"}` for a
    #: package, `{"path", "line", "platform", "category", "fix"}` for configuration, and `{"environment",
    #: "environment_kind", "service", "server", "fix"}` for live infrastructure.
    location = models.JSONField(default=dict, blank=True)
    first_seen = models.ForeignKey('security.SecurityScan', on_delete=models.SET_NULL, null=True, related_name='+')
    last_seen = models.ForeignKey('security.SecurityScan', on_delete=models.SET_NULL, null=True, related_name='+')
    fixed_at = models.DateTimeField(null=True, blank=True)
    #: Why it was muted, in the words of whoever muted it; empty when they gave none, or once it is open again.
    muted_note = models.TextField(blank=True, default='')
    #: The ticket written to fix it; every finding one fix clears shares it.
    fix_task = models.ForeignKey('sprints.Task', on_delete=models.SET_NULL, null=True, blank=True, related_name='security_findings')

    class Meta:
        ordering = ['-created_at']
        constraints = [models.UniqueConstraint(fields=['project', 'fingerprint'], name='security_finding_per_project')]
        indexes = [models.Index(fields=['project', 'status', 'severity'])]

    def __str__(self) -> str:
        return f'{self.severity} {self.rule} in {self.project_id}'

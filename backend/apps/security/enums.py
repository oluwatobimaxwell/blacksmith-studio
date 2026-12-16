"""The choices a scan's and a finding's rows take."""

from __future__ import annotations

from django.db import models

__all__ = ['SCAN_UNDER_WAY', 'FindingKind', 'FindingStatus', 'ScanSchedule', 'ScanStatus', 'ScanTrigger', 'Severity']


class ScanStatus(models.TextChoices):
    QUEUED = 'queued', 'Waiting to start'
    RUNNING = 'running', 'Scanning'
    DONE = 'done', 'Done'
    FAILED = 'failed', 'Failed'


#: A scan that has not finished: one waiting to start counts, so a second is not queued beside it.
SCAN_UNDER_WAY = (ScanStatus.QUEUED, ScanStatus.RUNNING)


class ScanTrigger(models.TextChoices):
    PUSH = 'push', 'A push to the default branch'
    NIGHTLY = 'nightly', 'The nightly scan'
    MANUAL = 'manual', 'Scan now'


class ScanSchedule(models.TextChoices):
    """How often a project is scanned on a clock, beside its pushes: the scheduled scan is what finds a package newly
    found vulnerable when nobody has pushed."""

    DAILY = 'daily', 'Every night'
    WEEKLY = 'weekly', 'Once a week'
    OFF = 'off', 'Never'


class Severity(models.TextChoices):
    CRITICAL = 'critical', 'Critical'
    HIGH = 'high', 'High'
    MEDIUM = 'medium', 'Medium'
    LOW = 'low', 'Low'

    @classmethod
    def rank(cls, severity: str) -> int:
        """How bad, the worst 0: the order findings are listed in, and how a fix's worst is picked."""
        return cls.values.index(severity)


class FindingStatus(models.TextChoices):
    OPEN = 'open', 'Open'
    #: Judged not a problem: kept, so it never comes back as new.
    MUTED = 'muted', 'Muted'
    #: A later scan no longer saw it.
    FIXED = 'fixed', 'Fixed'


class FindingKind(models.TextChoices):
    DEPENDENCY = 'dependency', 'Vulnerable package'
    SECRET = 'secret', 'Secret in the code'
    CODE = 'code', 'Unsafe code'
    CONFIG = 'config', 'Unsafe configuration'
    #: Read off what a deployed environment is running, not the repository.
    INFRASTRUCTURE = 'infrastructure', 'Live infrastructure'

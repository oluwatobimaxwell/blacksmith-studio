"""`SecuritySettings` — how a project is scanned."""

from __future__ import annotations

from datetime import datetime, timedelta

from django.db import models
from django.utils import timezone

from utils.models import BaseModel

from apps.security.enums import ScanSchedule, ScanTrigger

__all__ = ['SecuritySettings']

#: A weekly project is due once its last scheduled scan is this old: under seven days, so a scan that started a little
#: later in the night's spread still counts as a week ago.
WEEK = timedelta(days=6, hours=12)


class SecuritySettings(BaseModel):
    """One per project, made the first time anything asks (`SecuritySettings.of`)."""

    project = models.OneToOneField('projects.Project', on_delete=models.CASCADE, related_name='security_settings')
    #: Scanned on every push to the default branch.
    scan_on_push = models.BooleanField(default=True)
    #: Scanned on a clock too, by the nightly run: every night, once a week, or never.
    schedule = models.CharField(max_length=16, choices=ScanSchedule.choices, default=ScanSchedule.DAILY)

    def __str__(self) -> str:
        return f'Security settings for {self.project_id}'

    @classmethod
    def of(cls, project) -> 'SecuritySettings':
        return cls.objects.get_or_create(project=project)[0]

    def wants(self, trigger: str, last_scheduled: datetime | None) -> bool:
        """Whether a scan asked for by `trigger` runs: by hand always, on a push if pushes scan, and on the clock as the
        schedule says, a weekly one once its last scheduled scan (`last_scheduled`) is a week old."""
        if trigger == ScanTrigger.MANUAL:
            return True
        if trigger == ScanTrigger.PUSH:
            return self.scan_on_push
        if self.schedule == ScanSchedule.WEEKLY:
            return last_scheduled is None or timezone.now() - last_scheduled >= WEEK
        return self.schedule == ScanSchedule.DAILY

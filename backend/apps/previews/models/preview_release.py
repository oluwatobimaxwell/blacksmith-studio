"""`PreviewRelease` — one commit, built and put in front of traffic."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.previews.enums import FINISHED_RELEASE_STATES, ReleaseState, ReleaseTrigger

__all__ = ['PreviewRelease']


class PreviewRelease(BaseModel):
    environment = models.ForeignKey(
        'previews.PreviewEnvironment',
        on_delete=models.CASCADE,
        related_name='releases',
    )
    commit_sha = models.CharField(max_length=40)
    branch = models.CharField(max_length=255, blank=True, default='')
    #: The commit's first line and who wrote it, as GitHub had them.
    commit_message = models.CharField(max_length=255, blank=True, default='')
    commit_author = models.CharField(max_length=100, blank=True, default='')
    trigger = models.CharField(max_length=16, choices=ReleaseTrigger.choices)
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='+',
    )
    state = models.CharField(
        max_length=16,
        choices=ReleaseState.choices,
        default=ReleaseState.QUEUED,
    )
    #: Written for the person reading it. The host's own words go to
    #: the log and to the build console.
    error = models.TextField(blank=True, default='')
    #: How far into the host's build log this release has read.
    log_cursor = models.PositiveIntegerField(default=0)
    #: Everything the build printed, kept with the release so a failed
    #: deploy can be read days later. The tail, past `BUILD_LOG_LIMIT`.
    build_log = models.TextField(blank=True, default='')
    #: A fingerprint of the project's variables this release was built
    #: with. A different one now means the live release is behind them.
    variables_digest = models.CharField(max_length=64, blank=True, default='')
    #: The services to run, as planned when the build started, so the
    #: release goes out exactly as it was built.
    services = models.JSONField(default=list, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    BUILD_LOG_LIMIT = 300_000

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['environment', 'state'])]

    def __str__(self) -> str:
        return f'PreviewRelease({self.commit_sha[:7]}, {self.state})'

    @property
    def is_finished(self) -> bool:
        return self.state in FINISHED_RELEASE_STATES

    def append_log(self, lines: list[str]) -> None:
        """Add lines to the kept log; the caller saves."""
        if not lines:
            return
        text = self.build_log + ''.join(f'{line}\n' for line in lines)
        self.build_log = text[-self.BUILD_LOG_LIMIT:]

    @property
    def duration_seconds(self) -> int | None:
        if not (self.started_at and self.finished_at):
            return None
        return int((self.finished_at - self.started_at).total_seconds())

    @property
    def ref(self) -> str:
        return self.id.hex

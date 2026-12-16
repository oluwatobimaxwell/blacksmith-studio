"""Releases whose next step never ran: a worker that restarted, a queue
that lost a message. Without this they read as deploying forever, and
their environment is skipped by every sync and refused every sleep."""

from __future__ import annotations

from datetime import timedelta

from django.utils import timezone

from apps.previews.models import PreviewRelease
from apps.previews.services.messages import PreviewMessages
from apps.previews.services.preview_config import PreviewConfig
from apps.previews.services.releases import InFlightReleases

__all__ = ['StalledReleases']


class StalledReleases:
    #: Beyond the build's own limit: starting a release waits on health checks.
    MARGIN = timedelta(minutes=15)

    def __init__(self, config: PreviewConfig) -> None:
        self._cutoff = timedelta(seconds=config.build_timeout_seconds) + self.MARGIN

    def abandon(self) -> int:
        return InFlightReleases.fail(
            PreviewRelease.objects.filter(created_at__lt=timezone.now() - self._cutoff), PreviewMessages.STALLED,
        )

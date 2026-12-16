"""`PreviewSync` — the rows and the preview node, brought into line.

Visitors wake environments without asking us, nodes restart, rows are
deleted while the host is unreachable. The host is the truth for what
runs; the row is the truth for what should.
"""

from __future__ import annotations

import logging
from datetime import timedelta

from django.utils import timezone

from apps.projects.models import ProjectStatus

from apps.previews.enums import IN_FLIGHT_RELEASE_STATES, PreviewState
from apps.previews.models import PreviewEnvironment, PreviewRelease
from apps.previews.services.environments import PreviewLifecycle, PreviewPlan, WithdrawnPreviews
from apps.previews.services.host import PreviewHostClient
from apps.previews.services.preview_config import PreviewConfig
from apps.previews.services.sync.stalled_releases import StalledReleases
from apps.previews.services.sync.sync_report import SyncReport

logger = logging.getLogger(__name__)

__all__ = ['PreviewSync']


class PreviewSync:
    def __init__(self, *, host: PreviewHostClient | None = None, config: PreviewConfig | None = None) -> None:
        self._config = config or PreviewConfig.load()
        self._host = host or PreviewHostClient(self._config)
        self._lifecycle = PreviewLifecycle(self._host)

    def run(self) -> SyncReport:
        report = SyncReport(abandoned=StalledReleases(self._config).abandon())
        on_host = {one['ref']: one for one in self._host.environments()}
        busy = set(
            PreviewRelease.objects.filter(state__in=IN_FLIGHT_RELEASE_STATES)
            .values_list('environment_id', flat=True),
        )
        known = {environment.ref for environment in PreviewEnvironment.objects.only('id')}
        for environment in PreviewEnvironment.objects.exclude(state=PreviewState.IDLE).select_related('project'):
            if environment.pk not in busy:
                self._reconcile(environment, on_host.get(environment.ref), report)
        for ref in set(on_host) - known:
            self._host.remove(ref)
            report.removed += 1
        report.withdrawn = WithdrawnPreviews(self._lifecycle).remove_due()
        return report

    def _reconcile(self, environment: PreviewEnvironment, hosted: dict | None, report: SyncReport) -> None:
        plan = PreviewPlan.for_project(environment.project)
        was_held = environment.held
        held = WithdrawnPreviews(self._lifecycle).align(environment, plan)
        report.held += int(held and not was_held)
        if hosted is None:
            if environment.state in (PreviewState.LIVE, PreviewState.SLEEPING):
                logger.warning('previews: %s is gone from the host', environment.slug)
                environment.state = PreviewState.FAILED
                environment.live_release = None
                environment.save(update_fields=['state', 'live_release', 'updated_at'])
                report.lost += 1
            return
        if held:
            return
        now = timezone.now()
        if hosted.get('running') and environment.state == PreviewState.SLEEPING:
            environment.mark_awake()
            report.woken += 1
        received = int(hosted.get('received_bytes') or 0)
        if hosted.get('running') and received != environment.received_bytes:
            environment.received_bytes = received
            environment.last_visited_at = now
            environment.save(update_fields=['received_bytes', 'last_visited_at', 'updated_at'])
            report.visited += 1
        if environment.state == PreviewState.LIVE and self._should_sleep(environment, plan):
            self._lifecycle.sleep(environment)
            report.slept += 1

    def _should_sleep(self, environment: PreviewEnvironment, plan: PreviewPlan) -> bool:
        """An archived project's preview sleeps at once, so a visit that woke
        one buys it minutes, not a free host. One its workspace may no
        longer have is held by `_reconcile` instead."""
        if environment.project.status != ProjectStatus.ACTIVE:
            return True
        moments = [one for one in (environment.last_deployed_at, environment.last_visited_at) if one]
        if not moments:
            return False
        return max(moments) < timezone.now() - timedelta(minutes=plan.idle_minutes)

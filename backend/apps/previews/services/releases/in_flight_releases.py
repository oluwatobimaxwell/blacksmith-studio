"""`InFlightReleases` — giving up on releases that will not finish."""

from __future__ import annotations

from django.db.models import QuerySet
from django.utils import timezone

from apps.projects.services import JobLog

from apps.previews.enums import IN_FLIGHT_RELEASE_STATES, PreviewState, ReleaseState
from apps.previews.models import PreviewEnvironment
from apps.previews.services.preview_events import PreviewEvents
from apps.previews.services.releases.release_runner import JOB_KIND

__all__ = ['InFlightReleases']


class InFlightReleases:
    """Fails those of `releases` still in flight, with `message` as why. Their
    next step, if one ever runs, sees them finished and does nothing. A preview
    left with nothing live reads as failed, so it can be deployed again, and
    its build console closes."""

    @staticmethod
    def fail(releases: QuerySet, message: str) -> int:
        in_flight = releases.filter(state__in=IN_FLIGHT_RELEASE_STATES)
        owners = set(in_flight.values_list('environment_id', 'environment__project_id'))
        count = in_flight.update(state=ReleaseState.FAILED, error=message, finished_at=timezone.now())
        PreviewEnvironment.objects.filter(pk__in={env for env, _ in owners}, live_release__isnull=True).update(
            state=PreviewState.FAILED,
        )
        for project_id in {project for _, project in owners}:
            JobLog(project_id=project_id, kind=JOB_KIND).finish(ok=False, reason=message)
            PreviewEvents.changed(project_id)
        return count

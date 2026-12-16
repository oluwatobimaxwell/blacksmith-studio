"""`PreviewDatabaseSizes` — each preview's database held to its size.

Nightly, because the host measures every volume to answer. A database at
its limit gets one email and no more deploys until it is back under, or
the plan's size grows. The running preview is left alone: stopping it
would take down what the person is trying to clean up.
"""

from __future__ import annotations

import logging

from django.utils import timezone

from apps.previews.models import PreviewEnvironment
from apps.previews.services.host import PreviewHostClient
from apps.previews.services.environments.preview_plan import PreviewPlan

logger = logging.getLogger(__name__)

__all__ = ['PreviewDatabaseSizes']

MEGABYTE = 1024 * 1024


class PreviewDatabaseSizes:
    def __init__(self, host: PreviewHostClient | None = None) -> None:
        self._host = host or PreviewHostClient()

    def check(self) -> int:
        """Record every database's size; how many newly reached the limit."""
        sizes = self._host.database_sizes()
        filled = 0
        for environment in PreviewEnvironment.objects.select_related('project__organization', 'project__user'):
            if environment.ref not in sizes:
                continue
            filled += self._record(environment, sizes[environment.ref])
        return filled

    @staticmethod
    def _record(environment: PreviewEnvironment, used: int) -> int:
        size = PreviewPlan.for_project(environment.project).size
        full = size is not None and used >= size.database_mb * MEGABYTE
        newly_full = full and environment.database_full_at is None
        environment.database_bytes = used
        if newly_full:
            environment.database_full_at = timezone.now()
        elif not full:
            environment.database_full_at = None
        environment.save(update_fields=['database_bytes', 'database_full_at', 'updated_at'])
        if newly_full:
            from apps.previews.emails import PreviewDatabaseFullEmail

            try:
                PreviewDatabaseFullEmail(project=environment.project, limit_mb=size.database_mb).send()
            except Exception:
                logger.warning('previews: database-full email for %s not sent', environment.slug, exc_info=True)
        return int(newly_full)

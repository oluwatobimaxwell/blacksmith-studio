"""`SandboxGrantQuerySet` — questions asked of many grants at once."""

from __future__ import annotations

from django.db.models import Q, QuerySet
from django.utils import timezone

from apps.sandboxes.enums import LIVE_SANDBOX_STATES

__all__ = ['SandboxGrantQuerySet']


class SandboxGrantQuerySet(QuerySet):
    def live(self) -> 'SandboxGrantQuerySet':
        """Grants the gates still honour: `is_live`, asked of the table."""
        return self.filter(
            revoked_at__isnull=True, expires_at__gt=timezone.now(), sandbox__state__in=LIVE_SANDBOX_STATES,
        )

    def finished(self) -> 'SandboxGrantQuerySet':
        """Grants the gates no longer honour."""
        return self.filter(
            Q(revoked_at__isnull=False)
            | Q(expires_at__lte=timezone.now())
            | ~Q(sandbox__state__in=LIVE_SANDBOX_STATES),
        )

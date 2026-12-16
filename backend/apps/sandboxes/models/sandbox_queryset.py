"""`SandboxQuerySet` — questions asked of many sandboxes at once."""

from __future__ import annotations

from django.db.models import Exists, OuterRef, QuerySet

__all__ = ['SandboxQuerySet']


class SandboxQuerySet(QuerySet):
    def up(self) -> 'SandboxQuerySet':
        """Sandboxes that are running and can be reached, newest first."""
        from apps.sandboxes.enums import SandboxState

        return self.filter(state=SandboxState.READY).exclude(endpoint='').order_by('-created_at')

    def without_open_lease(self, *, own_only: bool = False) -> 'SandboxQuerySet':
        """Sandboxes nothing is using right now.

        Asked as "no open operation exists", not by excluding across the
        relation: that joins, reads a sandbox with no operations at all as
        having one open, and so never let a container whose first lease
        was never taken be reused or collected.
        """
        from apps.sandboxes.models.sandbox_operation import SandboxOperation

        open_lease = SandboxOperation.objects.filter(sandbox=OuterRef('pk'), ended_at__isnull=True)
        if own_only:
            # For the container's own session to claim it: one shared beside it does not hold it.
            open_lease = open_lease.filter(shared=False)
        return self.exclude(Exists(open_lease))

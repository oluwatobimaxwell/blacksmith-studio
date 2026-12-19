"""`DevLease` — whether a dev install's tunnel is live: its connection says so every so often, and a tunnel that stops
saying so, as when the Studio worker holding it dies with no disconnect, is taken as gone."""

from __future__ import annotations

from datetime import timedelta
from typing import TYPE_CHECKING, ClassVar

from django.db.models import Q
from django.utils import timezone

from apps.studio_apps.models.enums.backend_state import BackendState

if TYPE_CHECKING:
    from apps.studio_apps.models import AppBackend

__all__ = ['DevLease']


class DevLease:
    #: How often the connection renews it.
    RENEW_SECONDS: ClassVar[int] = 30
    #: How long it holds unrenewed: a few missed renewals, so a slow worker is not taken for a dead one.
    HOLDS: ClassVar[timedelta] = timedelta(seconds=90)

    def live(self) -> Q:
        """A filter for backends whose tunnel is live."""
        return Q(state=BackendState.RUNNING, updated_at__gte=timezone.now() - self.HOLDS)

    def holds(self, backend: AppBackend) -> bool:
        return backend.state == BackendState.RUNNING and backend.updated_at >= timezone.now() - self.HOLDS

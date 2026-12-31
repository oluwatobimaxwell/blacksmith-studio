"""`AppEmailCaps` — how much email one installation may send in a day, in all and to one address."""

from __future__ import annotations

import math
from datetime import timedelta
from typing import ClassVar

from django.db.models import Count, Min
from django.utils import timezone
from rest_framework.exceptions import Throttled

from apps.studio_apps.models import AppEmail, AppEmailState, AppInstallation

__all__ = ['AppEmailCaps']


class AppEmailCaps:
    """Counted over the last day, of what it asked to send: an unsubscribed address sent nothing, so it counts for
    nothing. Past either cap the whole send is refused, saying when it may send again, rather than sent in part."""

    PER_DAY: ClassVar[int] = 200
    PER_ADDRESS_PER_DAY: ClassVar[int] = 10
    DAY: ClassVar[timedelta] = timedelta(days=1)

    def __init__(self, installation: AppInstallation) -> None:
        self._installation = installation

    def check(self, addresses: list[str]) -> None:
        """Raises `Throttled` when sending to these would go past a cap."""
        if not addresses:
            return
        recent = AppEmail.objects.filter(
            installation=self._installation, created_at__gte=timezone.now() - self.DAY
        ).exclude(state=AppEmailState.SUPPRESSED)
        # At most a day's cap of rows, grouped once: the total and each address's count from the same read.
        sent = dict(recent.values_list('to_address').annotate(sent=Count('id')))
        if sum(sent.values()) + len(addresses) > self.PER_DAY:
            raise Throttled(
                wait=self._wait(recent),
                detail=f'This app may send {self.PER_DAY} emails a day from this workspace, and has sent its share.',
            )
        full = sorted(address for address in addresses if sent.get(address, 0) >= self.PER_ADDRESS_PER_DAY)
        if full:
            raise Throttled(
                wait=self._wait(recent.filter(to_address__in=full)),
                detail=f'This app may send {self.PER_ADDRESS_PER_DAY} emails a day to one address: '
                f'{", ".join(full)} has had them.',
            )

    def _wait(self, counted) -> int:
        """Seconds until the oldest of these is a day old, and frees its place."""
        oldest = counted.aggregate(at=Min('created_at'))['at']
        return max(1, math.ceil((oldest + self.DAY - timezone.now()).total_seconds())) if oldest else 1

"""`AppEventQuerySet` — the events Studio still has to deliver, and those it has stopped trying."""

from __future__ import annotations

from datetime import timedelta
from typing import ClassVar

from django.db import models
from django.utils import timezone

__all__ = ['AppEventQuerySet']


class AppEventQuerySet(models.QuerySet):
    #: How long one is tried before Studio stops trying it.
    TRIED_FOR: ClassVar[timedelta] = timedelta(days=1)

    def waiting(self) -> AppEventQuerySet:
        """Not yet taken by the backend and not past their day, oldest first, the order they are delivered in."""
        return self.filter(created_at__gte=timezone.now() - self.TRIED_FOR).order_by('created_at')

    def expired(self) -> AppEventQuerySet:
        return self.filter(created_at__lt=timezone.now() - self.TRIED_FOR)

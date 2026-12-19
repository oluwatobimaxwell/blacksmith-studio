"""`AppDataLimits` — how much an installation's backend may keep in Studio, and the one check of room left."""

from __future__ import annotations

from typing import ClassVar

from django.conf import settings
from django.db.models import QuerySet, Sum

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import AppInstallation

__all__ = ['AppDataLimits']


class AppDataLimits:
    """Settings may raise or lower the totals for a deployment; these are the defaults."""

    VALUE_BYTES: ClassVar[int] = 256 * 1024

    @staticmethod
    def storage_bytes() -> int:
        return getattr(settings, 'APP_STORAGE_BYTES', 50 * 1024 * 1024)

    @staticmethod
    def file_bytes() -> int:
        """All of an installation's files together."""
        return getattr(settings, 'APP_FILE_BYTES', 1024 * 1024 * 1024)

    @staticmethod
    def make_room(installation: AppInstallation, kept: QuerySet, adding: int, limit: int, *, full: str) -> None:
        """Refuses with `full` unless `adding` bytes fit beside what `kept` holds. Inside the caller's transaction, with
        the installation locked until it ends, so two writes cannot both fit in the room left for one."""
        AppInstallation.objects.lock(installation)
        if (kept.aggregate(total=Sum('size'))['total'] or 0) + adding > limit:
            raise AppRefused(full)

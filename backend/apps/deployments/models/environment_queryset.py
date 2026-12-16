"""`EnvironmentQuerySet` — a project's environments, those up among them: every one but a branch taken down."""

from __future__ import annotations

from django.db import models

__all__ = ['EnvironmentQuerySet']


class EnvironmentQuerySet(models.QuerySet):
    def up(self) -> EnvironmentQuerySet:
        return self.filter(taken_down_at__isnull=True)

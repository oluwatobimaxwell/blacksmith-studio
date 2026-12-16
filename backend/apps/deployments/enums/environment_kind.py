from __future__ import annotations

from django.db import models

__all__ = ['EnvironmentKind']


class EnvironmentKind(models.TextChoices):
    #: One per project, on its deploy branch.
    STAGING = 'staging', 'Staging'
    #: At most one per project; only its owners and admins deploy it.
    PRODUCTION = 'production', 'Production'
    #: Any number, each on a branch of its own.
    FEATURE = 'feature', 'Feature'
    #: An environment a project's people made for something else; nothing deploys to it by kind.
    OTHER = 'other', 'Other'

    @classmethod
    def deployed(cls) -> tuple[EnvironmentKind, ...]:
        """The kinds the project's deploys go to, each to the oldest environment of its type."""
        return (cls.STAGING, cls.PRODUCTION, cls.FEATURE)

    @classmethod
    def rank(cls, kind: str) -> int:
        """Where environments of `kind` come in a list of them: production first, then staging, feature, other."""
        listed = (cls.PRODUCTION, cls.STAGING, cls.FEATURE, cls.OTHER)
        return listed.index(kind) if kind in listed else len(listed)

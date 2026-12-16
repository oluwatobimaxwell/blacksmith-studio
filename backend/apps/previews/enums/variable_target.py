from __future__ import annotations

from django.db import models

__all__ = ['VariableTarget']


class VariableTarget(models.TextChoices):
    #: Set on the running backend.
    BACKEND = 'backend', 'Backend'
    #: Baked into the frontend's build, and so public.
    FRONTEND = 'frontend', 'Frontend'
    #: Written where Docker Compose reads it, for a project deployed to the workspace's own server: shared by its
    #: environments, or one environment's own.
    COMPOSE = 'compose', 'Compose'

    @classmethod
    def for_previews(cls) -> list[tuple[str, str]]:
        """What a preview on our servers reads."""
        return [(cls.BACKEND.value, cls.BACKEND.label), (cls.FRONTEND.value, cls.FRONTEND.label)]

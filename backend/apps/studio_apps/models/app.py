"""`App` — something that extends the studio: a tab, an artifact type, and later more (docs/apps-framework.md)."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

__all__ = ['App']


class App(BaseModel):
    #: Publisher and name, dotted: `studio.tickets`. The frontend's manifests name it the same way.
    key = models.CharField(max_length=100, unique=True)
    #: Ships with Studio: installed in every team workspace, on every project, and never turned off.
    is_built_in = models.BooleanField(default=False)

    class Meta:
        ordering = ['key']

    def __str__(self) -> str:
        return self.key

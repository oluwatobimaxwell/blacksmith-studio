"""`App` — something that extends the studio: a tab, an artifact type, and later more (docs/apps-framework.md)."""

from __future__ import annotations

import hashlib

from django.db import models

from utils.models import BaseModel

__all__ = ['App']


class App(BaseModel):
    #: Publisher and name, dotted: `studio.tickets`, `acme.roadmap`.
    key = models.CharField(max_length=100, unique=True)
    #: Ships with Studio: installed in every team workspace, on every project, and never turned off.
    is_built_in = models.BooleanField(default=False)
    #: What people see it called; a built-in's name is its manifest's, on the frontend.
    name = models.CharField(max_length=60, blank=True)
    #: The workspace that uploaded it, while it is its own and not in the Marketplace; none for a built-in.
    publisher = models.ForeignKey(
        'organizations.Organization', null=True, blank=True, on_delete=models.CASCADE, related_name='published_apps'
    )
    #: The first label of its own origin on the apps domain: `<origin_label>.<apps domain>`.
    origin_label = models.CharField(max_length=24, unique=True)

    class Meta:
        ordering = ['key']

    def __str__(self) -> str:
        return self.key

    @property
    def agent_name(self) -> str:
        """What the agent knows it by, in its tools' names: its key, dashed."""
        return self.key.replace('.', '-')

    @staticmethod
    def label_for(key: str) -> str:
        """The origin label an app with this key gets: the same every time, and never another app's."""
        return hashlib.sha256(key.encode()).hexdigest()[:24]

    def save(self, *args, **kwargs) -> None:
        if not self.origin_label:
            self.origin_label = self.label_for(self.key)
        super().save(*args, **kwargs)

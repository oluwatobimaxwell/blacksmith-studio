"""`PreviewSize` — what a live preview gets: CPU, memory, how big its
database may grow, Redis, and how long it stays awake without visitors.

Plans name a size; the size holds the numbers. The preview host clamps
them to its own maximums.
"""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

__all__ = ['PreviewSize']


class PreviewSize(BaseModel):
    slug = models.SlugField(max_length=40, unique=True)
    name = models.CharField(max_length=40)
    cpus = models.DecimalField(max_digits=4, decimal_places=2)
    memory_mb = models.PositiveIntegerField()
    database_mb = models.PositiveIntegerField()
    #: 0 means the preview has no Redis.
    redis_mb = models.PositiveIntegerField(default=0)
    idle_minutes = models.PositiveIntegerField()

    class Meta:
        ordering = ['memory_mb', 'slug']

    def __str__(self) -> str:
        return self.name

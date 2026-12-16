"""`JourneyStopKind` — the three stops each sprint puts on a blueprint project's road."""

from __future__ import annotations

from django.db import models

__all__ = ['JourneyStopKind']


class JourneyStopKind(models.TextChoices):
    KICKOFF = 'kickoff', 'Kickoff'
    STAGE = 'stage', 'Stage'
    RETRO = 'retro', 'Retro'

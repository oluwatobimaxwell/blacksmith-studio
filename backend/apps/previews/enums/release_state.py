from __future__ import annotations

from django.db import models

__all__ = ['FINISHED_RELEASE_STATES', 'IN_FLIGHT_RELEASE_STATES', 'ReleaseState']


class ReleaseState(models.TextChoices):
    QUEUED = 'queued', 'Queued'
    BUILDING = 'building', 'Building'
    STARTING = 'starting', 'Starting'
    LIVE = 'live', 'Live'
    FAILED = 'failed', 'Failed'
    #: A newer release was asked for before this one went live.
    SUPERSEDED = 'superseded', 'Superseded'
    #: Was live, and a newer release replaced it.
    RETIRED = 'retired', 'Retired'


FINISHED_RELEASE_STATES = (
    ReleaseState.LIVE, ReleaseState.FAILED, ReleaseState.SUPERSEDED, ReleaseState.RETIRED,
)

IN_FLIGHT_RELEASE_STATES = (ReleaseState.QUEUED, ReleaseState.BUILDING, ReleaseState.STARTING)

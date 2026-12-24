"""`FlowMoment` — when a Flow stage's action runs: as a ticket enters the stage, or as it leaves."""

from django.db import models

__all__ = ['FlowMoment']


class FlowMoment(models.TextChoices):
    ENTERED = 'entered', 'Entered'
    LEFT = 'left', 'Left'

    def stage_of(self, source: str, target: str) -> str:
        """The stage whose action it is, for a move from `source` to `target`: the one entered, or the one left."""
        return target if self is FlowMoment.ENTERED else source

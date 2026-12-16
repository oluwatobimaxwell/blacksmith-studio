from __future__ import annotations

from django.db import models

__all__ = ['ProposalState']


class ProposalState(models.TextChoices):
    #: Shown to the developer, waiting for Confirm or Decline.
    WAITING = 'waiting', 'Waiting'
    #: Confirmed and made.
    APPLIED = 'applied', 'Applied'
    #: Confirmed, and a change could not be made: why is its result.
    FAILED = 'failed', 'Failed'
    DECLINED = 'declined', 'Declined'
    #: Not answered in time, or the agent moved on from it.
    EXPIRED = 'expired', 'Expired'

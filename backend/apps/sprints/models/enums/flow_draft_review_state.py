"""`FlowDraftReviewState` — where an automatic stage's review of a ticket's intent or spec stands."""

from django.db import models

__all__ = ['FlowDraftReviewState']


class FlowDraftReviewState(models.TextChoices):
    REVIEWING = 'reviewing', 'The reviewer reads the draft'
    CHANGES_ASKED = 'changes_asked', 'The reviewer asked for changes'
    REDRAFTING = 'redrafting', 'The planner rewrites the draft'
    REDRAFTED = 'redrafted', 'The planner rewrote the draft'

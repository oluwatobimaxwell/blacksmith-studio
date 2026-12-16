from django.db import models

__all__ = ['CheckRequestOutcome']


class CheckRequestOutcome(models.TextChoices):
    """How an answered request came out, judged against the learner's source."""

    CONFIRMED = 'confirmed', 'Confirmed'
    TEAMMATE_WRONG = 'teammate_wrong', 'Teammate was wrong'
    UNCONFIRMED = 'unconfirmed', 'Unconfirmed'

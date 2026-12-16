"""A claim a teammate flagged for checking, and what the checker found."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.ai.models.claim_finding import ClaimFinding

__all__ = ['ClaimCheck']


class ClaimCheck(BaseModel):
    """Recorded by `check_claim` while the reply is being written, moved
    onto the reply the learner reads when it is saved, then checked in
    the background. Kept whatever the finding, so the checker can be
    measured on real traffic."""

    message = models.ForeignKey('ai.Message', on_delete=models.CASCADE, related_name='claim_checks')
    #: The learner the claim was made to.
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='claim_checks')
    agent_slug = models.CharField(max_length=64)
    sentence = models.TextField()
    query = models.TextField()
    #: What the learner is asked if it can't be confirmed: one direct
    #: question about the fact in doubt, with no hint at the answer.
    #: Blank on claims flagged before teammates wrote one.
    question = models.TextField(blank=True, default='')

    finding = models.CharField(max_length=16, choices=ClaimFinding.choices, blank=True, default='')
    #: Most of the passage was on the page when we fetched it.
    grounded = models.BooleanField(default=False)
    url = models.URLField(max_length=2000, blank=True, default='')
    passage = models.TextField(blank=True, default='')
    checked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['created_at']

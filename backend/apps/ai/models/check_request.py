"""A teammate asking the learner to check a claim it couldn't confirm."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.ai.models.check_request_outcome import CheckRequestOutcome
from apps.ai.models.check_request_status import CheckRequestStatus

__all__ = ['CheckRequest']


class CheckRequest(BaseModel):
    """At most one open per learner: more than one turns a favour into
    homework, and homework gets ignored."""

    claim_check = models.OneToOneField('ai.ClaimCheck', on_delete=models.CASCADE, related_name='request')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='check_requests')
    conversation = models.ForeignKey('ai.Conversation', on_delete=models.CASCADE, related_name='check_requests')
    status = models.CharField(max_length=16, choices=CheckRequestStatus.choices, default=CheckRequestStatus.OPEN)
    due_at = models.DateTimeField()

    answered_at = models.DateTimeField(null=True, blank=True)
    outcome = models.CharField(max_length=16, choices=CheckRequestOutcome.choices, blank=True, default='')
    #: An answer that couldn't be confirmed gets one follow-up, no more.
    follow_up_asked = models.BooleanField(default=False)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['user'],
                condition=models.Q(status=CheckRequestStatus.OPEN),
                name='one_open_check_request_per_user',
            ),
        ]

    @property
    def latest_answer(self):
        """The answer the request now stands on, or `None` before any."""
        return self.answers.order_by('-created_at').first()

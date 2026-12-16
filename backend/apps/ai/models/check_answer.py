"""One answer a learner gave to a check request."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.ai.models.check_request_outcome import CheckRequestOutcome
from apps.ai.models.check_request_status import CheckRequestStatus

__all__ = ['CheckAnswer']


class CheckAnswer(BaseModel):
    """A request takes at most two: the first try and the one follow-up.
    Each is its own chat message, so each keeps what it said and how its
    source held up."""

    request = models.ForeignKey('ai.CheckRequest', on_delete=models.CASCADE, related_name='answers')
    #: The learner's chat message that carried it, once it is sent.
    message = models.OneToOneField(
        'ai.Message', on_delete=models.SET_NULL, null=True, blank=True, related_name='check_answer',
    )
    finding = models.TextField()
    url = models.URLField(max_length=2000)
    outcome = models.CharField(max_length=16, choices=CheckRequestOutcome.choices)

    class Meta:
        ordering = ['created_at']

    @property
    def can_try_again(self) -> bool:
        """The follow-up is still theirs to give, and this is the answer it
        follows: the next step sits under the latest answer, not the ask."""
        request = self.request
        return (
            request.status == CheckRequestStatus.OPEN
            and request.follow_up_asked
            and request.latest_answer == self
        )

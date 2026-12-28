"""`FlowDraftReview` — an automatic stage's review of a ticket's intent or spec: one per run of the stage's review
action, so a ticket entering the stage again starts afresh. Where it stands, what the reviewer last asked for, and how
many times it asked."""

from django.db import models

from apps.sprints.models.enums.flow_draft_part import FlowDraftPart
from apps.sprints.models.enums.flow_draft_review_state import FlowDraftReviewState
from apps.sprints.models.flow_action_run import FlowActionRun
from utils.models import BaseModel


class FlowDraftReview(BaseModel):
    run = models.OneToOneField(FlowActionRun, on_delete=models.CASCADE, related_name='draft_review')
    part = models.CharField(max_length=8, choices=FlowDraftPart.choices)
    state = models.CharField(
        max_length=16, choices=FlowDraftReviewState.choices, default=FlowDraftReviewState.REVIEWING
    )
    #: What the reviewer last asked the planner to change.
    note = models.TextField(blank=True, default='')
    #: How many times the reviewer asked for changes.
    rounds = models.PositiveSmallIntegerField(default=0)

    def __str__(self) -> str:
        return f'{self.part} review: {self.state}'

"""`ReviewIntent` — on an automatic Plan, the reviewer approves the intent in place of the owner."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.stages.common.actions.review_draft import ReviewDraft
from apps.sprints.models import FlowDraftPart


class ReviewIntent(ReviewDraft):
    part = FlowDraftPart.INTENT
    summary = 'Review the intent in place of the owner.'

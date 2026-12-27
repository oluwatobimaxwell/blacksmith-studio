"""`ReviewSpec` — on an automatic Specs, the reviewer approves the spec in place of the owner, read against the code."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.stages.common.actions.review_draft import ReviewDraft
from apps.sprints.models import FlowDraftPart


class ReviewSpec(ReviewDraft):
    part = FlowDraftPart.SPEC
    summary = 'Review the spec in place of the owner.'

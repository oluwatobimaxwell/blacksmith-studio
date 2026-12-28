"""`DraftSpec` — the planning agent drafts the ticket's spec from its approved intent, for its owner to approve."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.stages.common.actions.draft_with_planner import DraftWithPlanner
from apps.sprints.models import FlowDraftPart


class DraftSpec(DraftWithPlanner):
    part = FlowDraftPart.SPEC
    summary = 'Draft the spec from the approved intent.'

"""`DraftIntent` — the planning agent drafts the ticket's intent, for its owner to approve."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.stages.common.actions.draft_with_planner import DraftWithPlanner
from apps.sprints.models import FlowDraftPart


class DraftIntent(DraftWithPlanner):
    part = FlowDraftPart.INTENT
    summary = 'Draft the intent for the owner to approve.'

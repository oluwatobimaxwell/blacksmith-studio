"""`AskSpecApproval` — the owner is asked to approve the spec once it is drafted."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.stages.common.actions.ask_draft_approval import AskDraftApproval
from apps.sprints.models import FlowDraftPart


class AskSpecApproval(AskDraftApproval):
    part = FlowDraftPart.SPEC
    summary = 'Ask the owner to approve the spec.'

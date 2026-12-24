"""`AskIntentApproval` — ask the owner to approve the intent. Not built yet."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class AskIntentApproval(BaseAction):
    kind = FlowActionKind.EMAIL
    summary = 'Ask the owner to approve the intent.'

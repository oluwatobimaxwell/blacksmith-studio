"""`DraftIntent` — draft the intent for the owner to approve. Not built yet."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class DraftIntent(BaseAction):
    kind = FlowActionKind.AGENT
    summary = 'Draft the intent for the owner to approve.'

"""`DraftSpec` — draft the spec from the approved intent. Not built yet."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class DraftSpec(BaseAction):
    kind = FlowActionKind.AGENT
    summary = 'Draft the spec from the approved intent.'

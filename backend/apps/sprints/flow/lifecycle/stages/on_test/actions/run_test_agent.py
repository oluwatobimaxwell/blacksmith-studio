"""`RunTestAgent` — test the change against the spec by clicking through it. Not built yet."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class RunTestAgent(BaseAction):
    kind = FlowActionKind.AGENT
    summary = 'Test the change against the spec by clicking through it.'

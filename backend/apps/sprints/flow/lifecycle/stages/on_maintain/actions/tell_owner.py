"""`TellOwner` — tell the owner a ticket needs looking after. Not built yet."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class TellOwner(BaseAction):
    kind = FlowActionKind.EMAIL
    summary = 'Tell the owner a ticket needs looking after.'

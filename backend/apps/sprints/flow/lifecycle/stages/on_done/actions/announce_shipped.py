"""`AnnounceShipped` — tell the team the ticket shipped. Not built yet."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class AnnounceShipped(BaseAction):
    kind = FlowActionKind.EMAIL
    summary = 'Tell the team the ticket shipped.'

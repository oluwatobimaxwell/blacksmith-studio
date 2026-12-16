"""`SessionToolsView` — the tools the code session has, with their words and arguments, for it to offer."""

from __future__ import annotations

import json

from django.http import HttpRequest, HttpResponse

from studio.agent.tools.base import Capability, Effect, Surface, ToolRegistry
from studio.agent.session.session_answer import SessionAnswer
from studio.agent.session.session_tool_view import SessionToolView

__all__ = ['SessionToolsView']


class SessionToolsView(SessionToolView):
    def get(self, request: HttpRequest, token: str) -> HttpResponse:
        tools = [
            {
                'name': tool_cls.name, 'description': tool_cls.description, 'input_schema': tool_cls.schema(),
                # Only these run while the agent plans, before the developer approves the plan.
                'read_only': tool_cls.effect == Effect.READ,
            }
            for tool_cls in ToolRegistry.tools(list(Capability), Surface.CODE)
        ]
        return SessionAnswer.said(json.dumps({'tools': tools}), 200)

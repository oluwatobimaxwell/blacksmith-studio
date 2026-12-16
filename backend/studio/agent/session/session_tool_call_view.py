"""`SessionToolCallView` — one of the code session's tools called by name, with the arguments the agent gave."""

from __future__ import annotations

from django.http import HttpRequest, HttpResponse

from utils.json_body import json_body

from studio.agent.bridge import ToolRunner
from studio.agent.session.session_tool_view import SessionToolView

__all__ = ['SessionToolCallView']


class SessionToolCallView(SessionToolView):
    def post(self, request: HttpRequest, token: str, name: str) -> HttpResponse:
        tool = self.tool_named(name)
        if tool is None:
            return self.no_such_tool()
        result = ToolRunner.run(tool, self.studio_context, json_body(request))
        return self.answered(result, token=token, name=name)

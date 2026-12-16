"""`SessionToolWaitingView` — what a code session's tool waits on, asked again: still waiting, or what came of it."""

from __future__ import annotations

from django.http import HttpRequest, HttpResponse

from studio.agent.session.session_tool_view import SessionToolView

__all__ = ['SessionToolWaitingView']


class SessionToolWaitingView(SessionToolView):
    def get(self, request: HttpRequest, token: str, name: str, waiting_on: str) -> HttpResponse:
        tool = self.tool_named(name)
        if tool is None:
            return self.no_such_tool()
        result = tool.resume(self.studio_context, waiting_on)
        return self.answered(result, token=token, name=name)

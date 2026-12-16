"""`SessionToolView` — what every address of the code session's tools shares: the grant its token opens, as a studio
context, and the tool it names."""

from __future__ import annotations

from typing import Any

from django.http import HttpRequest, HttpResponse
from django.urls import reverse
from django.utils.decorators import method_decorator
from django.utils.functional import cached_property
from django.views import View
from django.views.decorators.csrf import csrf_exempt

from studio.agent.bridge import SessionContext
from studio.agent.tools.base import StudioContext, StudioTool, Surface, ToolRegistry, ToolResult
from studio.agent.session.session_answer import SessionAnswer

__all__ = ['SessionToolView']


@method_decorator(csrf_exempt, name='dispatch')
class SessionToolView(View):
    """Not an API: the session's tools are the only client, so no session cookie and no envelope, only the words the
    agent reads."""

    def dispatch(self, request: HttpRequest, *args: Any, **kwargs: Any) -> HttpResponse:
        from apps.sandboxes.services.agent_tools import AgentToolContext

        self.grant = AgentToolContext.for_token(kwargs['token'])
        if self.grant is None:
            return SessionAnswer.of(ToolResult.refused('no_grant', 'No such grant.'))
        return super().dispatch(request, *args, **kwargs)

    @cached_property
    def studio_context(self) -> StudioContext:
        """Built only for a call: the list needs the grant alone."""
        return SessionContext.of(self.grant)

    @staticmethod
    def tool_named(name: str) -> StudioTool | None:
        """The tool, when it is one the code session has."""
        tool_cls = ToolRegistry.named(name)
        return tool_cls() if tool_cls is not None and Surface.CODE in tool_cls.surfaces else None

    @staticmethod
    def answered(result: ToolResult, *, token: str, name: str) -> HttpResponse:
        """The tool's answer; a waiting one names where the tool is asked again."""
        location = ''
        if result.is_waiting:
            location = reverse('session-tool-waiting', kwargs={'token': token, 'name': name, 'waiting_on': result.waiting_on})
        return SessionAnswer.of(result, location=location)

    @staticmethod
    def no_such_tool() -> HttpResponse:
        return SessionAnswer.of(ToolResult.refused(
            'no_such_tool', 'That tool is not one this session has. Say so, and ask the developer to do it in the app.',
        ))

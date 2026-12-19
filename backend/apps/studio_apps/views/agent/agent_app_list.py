"""`GET /git-gate/<token>/agent/apps`: the apps whose tools and skills a code chat's agent has, each at its address.

Asked by the sidecar when a session starts, as it asks for connectors. Answers JSON, for the sidecar."""

from __future__ import annotations

from django.http import HttpRequest, JsonResponse
from django.views import View

from apps.sandboxes.services.agent_tools import AgentToolContext
from apps.sandboxes.services.git_gate import GitGrants
from apps.studio_apps.agent_tools import AppToolbox

__all__ = ['AgentAppListView']


class AgentAppListView(View):
    def get(self, request: HttpRequest, token: str) -> JsonResponse:
        context = AgentToolContext.for_token(token)
        if context is None:
            return JsonResponse({'apps': []}, status=404)
        apps = AppToolbox().code_chat_servers(
            user=context.actor, project=context.project, tools_url=GitGrants.agent_tools_url_for(token)
        )
        return JsonResponse({'apps': apps})

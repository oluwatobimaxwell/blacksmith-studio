"""`POST /git-gate/<token>/agent/apps/<key>/mcp`: a code chat's agent speaking MCP to one app, through Studio.

The agent's MCP client sees an ordinary Streamable HTTP server that answers in JSON, as connectors' gateway does: no
event stream (GET is refused) and no session to end (DELETE does nothing)."""

from __future__ import annotations

import json

from django.http import HttpRequest, HttpResponse, JsonResponse
from django.utils.decorators import method_decorator
from django.views import View
from django.views.decorators.csrf import csrf_exempt

from apps.sandboxes.services.agent_tools import AgentToolContext
from apps.studio_apps.agent_tools import AppToolbox

__all__ = ['AgentAppGatewayView']


@method_decorator(csrf_exempt, name='dispatch')
class AgentAppGatewayView(View):
    http_method_names = ['post', 'get', 'delete']

    def post(self, request: HttpRequest, token: str, key: str) -> HttpResponse:
        context = AgentToolContext.for_token(token)
        if context is None:
            return HttpResponse('No such grant.', status=404)
        gateway = AppToolbox().gateway(user=context.actor, project=context.project, app_key=key)
        if gateway is None:
            return HttpResponse('This app is not on for this project.', status=404)
        try:
            payload = json.loads(request.body or b'null')
        except ValueError:
            return HttpResponse('Not JSON.', status=400)
        if not isinstance(payload, (dict, list)) or not payload:
            return HttpResponse('Not a JSON-RPC message.', status=400)
        answer = gateway.relay(payload)
        return HttpResponse(status=202) if answer is None else JsonResponse(answer, safe=False)

    def get(self, request: HttpRequest, token: str, key: str) -> HttpResponse:
        return HttpResponse(status=405)

    def delete(self, request: HttpRequest, token: str, key: str) -> HttpResponse:
        return HttpResponse(status=200)

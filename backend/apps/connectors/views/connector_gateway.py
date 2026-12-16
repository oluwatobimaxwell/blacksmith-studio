"""`POST /git-gate/<token>/agent/connectors/<slug>/mcp`: an agent speaking MCP to one connector, through the gateway.

The agent's MCP client sees an ordinary Streamable HTTP server that answers in JSON. It opens no event stream of its
own (GET is refused, as the transport allows) and has no session to end here (DELETE is accepted and does nothing)."""

from __future__ import annotations

import json

from django.http import HttpRequest, HttpResponse, JsonResponse
from django.utils.decorators import method_decorator
from django.views import View
from django.views.decorators.csrf import csrf_exempt

from apps.sandboxes.services.agent_tools import AgentToolContext
from apps.sandboxes.services.git_gate import GitGrants

from apps.connectors.services import McpGateway, ProjectConnectors

__all__ = ['ConnectorGatewayView']


@method_decorator(csrf_exempt, name='dispatch')
class ConnectorGatewayView(View):
    http_method_names = ['post', 'get', 'delete']

    def post(self, request: HttpRequest, token: str, slug: str) -> HttpResponse:
        grant = GitGrants().find(token)
        if grant is None or grant.sandbox is None:
            return HttpResponse('No such grant.', status=404)
        connector = ProjectConnectors.usable_by_slug(grant.project, slug)
        if connector is None:
            return HttpResponse('This connector is not on for this project.', status=404)
        try:
            payload = json.loads(request.body or b'null')
        except ValueError:
            return HttpResponse('Not JSON.', status=400)
        if not isinstance(payload, (dict, list)) or not payload:
            return HttpResponse('Not a JSON-RPC message.', status=400)
        answer = McpGateway(connector, project=grant.project, actor=AgentToolContext(grant).actor).relay(
            payload, session_id=request.headers.get('Mcp-Session-Id', ''), protocol=request.headers.get('MCP-Protocol-Version', ''),
        )
        response = HttpResponse(status=202) if answer.body is None else JsonResponse(answer.body, safe=False, status=answer.status)
        if answer.session_id:
            response['Mcp-Session-Id'] = answer.session_id
        return response

    def get(self, request: HttpRequest, token: str, slug: str) -> HttpResponse:
        return HttpResponse(status=405)

    def delete(self, request: HttpRequest, token: str, slug: str) -> HttpResponse:
        return HttpResponse(status=200)

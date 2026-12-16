"""`GET /git-gate/<token>/agent/connectors`: the connectors a run's agent may call, each at its gateway address.

Asked by the sidecar when a session starts, which keeps them on the session's run. Answers JSON, for the sidecar,
not words for the agent."""

from __future__ import annotations

from django.http import HttpRequest, JsonResponse
from django.views import View

from apps.sandboxes.services.agent_tools import AgentToolContext

from apps.connectors.services import ProjectConnectors, SessionConnectors
from apps.connectors.utils import gateway_url

__all__ = ['AgentConnectorListView']


class AgentConnectorListView(View):
    def get(self, request: HttpRequest, token: str) -> JsonResponse:
        context = AgentToolContext.for_token(token)
        if context is None:
            return JsonResponse({'connectors': []}, status=404)
        connectors = list(ProjectConnectors.usable(context.project))
        SessionConnectors.record(context.subject, connectors)
        return JsonResponse({'connectors': [
            {
                'name': connector.slug, 'title': connector.name, 'catalogue_key': connector.catalogue_key,
                'url': gateway_url(token, connector.slug), 'read_only_tools': connector.read_only_tools(),
            }
            for connector in connectors
        ]})

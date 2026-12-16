"""Mounted in the sandboxes' gate, before its catch-all: the agent's way to its project's connectors."""

from django.urls import path

from apps.connectors.views import AgentConnectorListView, ConnectorGatewayView

urlpatterns = [
    path('<str:token>/agent/connectors', AgentConnectorListView.as_view(), name='agent-connectors'),
    path('<str:token>/agent/connectors/<slug:slug>/mcp', ConnectorGatewayView.as_view(), name='agent-connector-gateway'),
]

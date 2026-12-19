"""Mounted in the sandboxes' gate, before its catch-all: a code chat's agent's way to its project's apps."""

from django.urls import path

from apps.studio_apps.views.agent import AgentAppGatewayView, AgentAppListView

urlpatterns = [
    path('<str:token>/agent/apps', AgentAppListView.as_view(), name='agent-apps'),
    path('<str:token>/agent/apps/<str:key>/mcp', AgentAppGatewayView.as_view(), name='agent-app-gateway'),
]

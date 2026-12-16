"""The code session's tools, under the git gate beside its other ways to the app."""

from django.urls import path

from studio.agent.session.session_tool_call_view import SessionToolCallView
from studio.agent.session.session_tool_waiting_view import SessionToolWaitingView
from studio.agent.session.session_tools_view import SessionToolsView

urlpatterns = [
    path('<str:token>/agent/tools', SessionToolsView.as_view(), name='session-tools'),
    path('<str:token>/agent/tools/<str:name>', SessionToolCallView.as_view(), name='session-tool'),
    path(
        '<str:token>/agent/tools/<str:name>/waiting/<path:waiting_on>',
        SessionToolWaitingView.as_view(),
        name='session-tool-waiting',
    ),
]

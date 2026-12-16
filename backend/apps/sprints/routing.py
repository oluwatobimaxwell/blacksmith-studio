"""WebSocket routes for the sprints module."""

from django.urls import path

from apps.sprints.consumers import SprintEventsConsumer

websocket_urlpatterns = [
    path(
        'ws/sprints/<uuid:project_id>/',
        SprintEventsConsumer.as_asgi(),
    ),
]

from django.urls import path

from apps.deployments.consumers.container_terminal import ContainerTerminalConsumer

websocket_urlpatterns = [
    path('ws/deployments/<uuid:project_id>/deployments/<uuid:deployment_id>/terminal/', ContainerTerminalConsumer.as_asgi()),
]

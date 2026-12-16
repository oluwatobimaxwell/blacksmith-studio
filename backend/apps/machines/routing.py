from django.urls import path

from apps.machines.consumers.agent import MachineAgentConsumer

websocket_urlpatterns = [
    path('ws/machines/agent/', MachineAgentConsumer.as_asgi()),
]

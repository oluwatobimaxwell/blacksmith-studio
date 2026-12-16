"""WebSocket routes for the AI module.

`/ws/ai/inbox/` is the per-user chat event stream: new-message pushes,
so open threads and unread badges update as they land.
"""

from django.urls import path

from apps.ai.consumers.inbox import InboxConsumer

websocket_urlpatterns = [
    path('ws/ai/inbox/', InboxConsumer.as_asgi()),
]

from django.urls import path

from apps.studio_apps.consumers import AppDevConsumer

websocket_urlpatterns = [
    path('ws/apps/dev/', AppDevConsumer.as_asgi()),
]

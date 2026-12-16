from django.urls import path

from apps.realtime.consumers import AppConsumer

websocket_urlpatterns = [
    # One endpoint. What a client cares about is a subscription, not a
    # URL — see `AppConsumer`.
    path('ws/', AppConsumer.as_asgi()),
]

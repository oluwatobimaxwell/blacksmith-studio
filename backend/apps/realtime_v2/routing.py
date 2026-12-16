from django.urls import path

from apps.realtime_v2.consumer import ChannelConsumer

websocket_urlpatterns = [
    path('ws/v2/', ChannelConsumer.as_asgi()),
]

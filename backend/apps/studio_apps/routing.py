from django.urls import path, re_path

from apps.studio_apps.consumers import AppDevConsumer, AppScreenSocketConsumer

websocket_urlpatterns = [
    path('ws/apps/dev/', AppDevConsumer.as_asgi()),
    re_path(r'^(?P<version>[^/]+)/__vite_hmr$', AppScreenSocketConsumer.as_asgi()),
]

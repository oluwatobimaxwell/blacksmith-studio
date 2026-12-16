"""ASGI config for Blacksmith Studio.

Routes HTTP via Django's ASGI app and WebSockets via Channels'
ProtocolTypeRouter. Each app owns its own WS routing module
(`apps.ai.routing`, `apps.sprints.routing`, …), named in
`WEBSOCKET_ROUTES`, and we concatenate them here.
"""

import os
from importlib import import_module

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

# Django ASGI app must be created before importing anything that
# touches the ORM (Channels routing pulls in consumers that may
# import models).
from django.core.asgi import get_asgi_application  # noqa: E402

django_asgi_app = get_asgi_application()

from channels.auth import AuthMiddlewareStack  # noqa: E402
from channels.routing import ProtocolTypeRouter, URLRouter  # noqa: E402

from django.conf import settings  # noqa: E402


application = ProtocolTypeRouter(
    {
        'http': django_asgi_app,
        'websocket': AuthMiddlewareStack(
            URLRouter([
                pattern
                for module in settings.WEBSOCKET_ROUTES
                for pattern in import_module(module).websocket_urlpatterns
            ]),
        ),
    }
)

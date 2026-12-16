"""Channels & DMs notification handlers.

Importing this package registers each handler in
`apps.notifications.handlers.registry` via the `@register_handler`
decorators on each module's class. `apps.NotificationsConfig.ready`
imports this package on startup.
"""

from . import (  # noqa: F401
    channel_mentioned,
    dm_unread_digest,
)

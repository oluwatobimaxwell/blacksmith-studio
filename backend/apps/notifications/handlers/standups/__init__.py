"""Standups notification handlers — the team roll-up and the single
morning digest that carries it.

Importing this package registers each handler in the registry via the
`@register_handler` decorators. `apps.NotificationsConfig.ready`
imports it on startup.
"""

from . import (  # noqa: F401
    morning_digest,
    team_activity_digest,
)

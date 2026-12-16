"""Meeting-domain notification handlers.

Importing this package registers each handler in
`apps.notifications.handlers.registry` via the `@register_handler`
decorators on each module's class. `apps.NotificationsConfig.ready`
imports this package on startup so the dispatcher can resolve
`event_kind` → handler without a hard-coded switch.
"""

from . import (  # noqa: F401
    meeting_completed_summary,
    meeting_missed,
    meeting_reminder_15m,
    meeting_scheduled,
)

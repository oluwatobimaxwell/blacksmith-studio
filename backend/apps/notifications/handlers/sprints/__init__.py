"""Sprint-domain notification handlers.

Importing this package registers each handler in
`apps.notifications.handlers.registry` via the `@register_handler`
decorators on each module's class. `apps.NotificationsConfig.ready`
imports this package on startup so the dispatcher can resolve
`event_kind` → handler without a hard-coded switch.
"""

from . import (  # noqa: F401
    delivery_switched,
    next_sprint_ready,
    project_plan_ready,
    sprint_completed,
    sprint_ending_soon,
    sprint_missed_retro,
    sprint_started,
    sprint_tasks_drafted,
)

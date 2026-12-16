"""Setup + activation notification handlers.

Importing this package registers each handler in
`apps.notifications.handlers.registry` via the `@register_handler`
decorators on each module's class. `apps.NotificationsConfig.ready`
imports this package on startup.
"""

from . import (  # noqa: F401
    account_welcome,
    codebase_study_done,
    meeting_starting_now,
    project_setup_incomplete_nudge,
    roadmap_ready,
    sprint_kickoff_scheduled,
)

"""Task-thread notification handlers.

Importing this package registers each handler in
`apps.notifications.handlers.registry` via the `@register_handler`
decorators on each module's class. `apps.NotificationsConfig.ready`
imports this package on startup so the dispatcher can resolve
`event_kind` → handler without a hard-coded switch.
"""

from . import (  # noqa: F401
    pr_review_completed,
    pr_review_no_changes,
    task_assigned,
    task_comment_posted,
)

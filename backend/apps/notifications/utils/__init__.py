"""Internal helpers for `apps.notifications`.

Modules:
  - `payloads` — cross-channel `NotificationPayload` dataclass that
    handlers produce and channels consume.
  - `links`    — FE app URL builders for links that belong to no
    project (inbox, home).
  - `project_urls` — `ProjectUrls`, every link into one project, used
    by handlers when filling in email CTA / inbox `action_url` slots.
"""

from .contexts import project_notification_context
from .email_assets import (
    agent_avatar_url,
    agent_display_name,
    agent_initial,
    site_origin,
)
from .links import (
    app_base,
    resume_report_url,
    workspace_id_for,
)
from .payloads import NotificationPayload
from .project_urls import ProjectUrls

__all__ = [
    'NotificationPayload',
    'ProjectUrls',
    'agent_avatar_url',
    'agent_display_name',
    'agent_initial',
    'app_base',
    'project_notification_context',
    'resume_report_url',
    'site_origin',
    'workspace_id_for',
]

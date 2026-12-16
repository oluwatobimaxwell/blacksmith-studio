from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime

from apps.billing.plans import PreviewSizeSpec

from apps.previews.models import PreviewRelease
from apps.previews.services.recipes import PreviewLink

__all__ = ['PreviewSnapshot']


@dataclass(frozen=True)
class PreviewSnapshot:
    """What the preview card shows, whether or not a preview exists."""

    available: bool
    reason: str
    #: What stops a deploy: `project` (it can't have a preview) or `plan`
    #: (the workspace's plan doesn't allow one now). Empty when nothing does.
    blocked_by: str
    #: For a `plan` block, which one: `live_previews`, `plan_needed`,
    #: `trial_ended` or `past_due`, or `restricted` for someone who can't
    #: manage the workspace's billing and so isn't told.
    plan_block: str
    state: str
    url: str
    hostname: str
    #: Its public addresses: frontend, backend, API docs. Empty until live.
    links: list[PreviewLink]
    #: The branch the preview follows: the default branch it last built.
    branch: str
    auto_deploy: bool
    #: Whether the reader may change or remove it, not only deploy.
    can_manage: bool
    idle_minutes: int
    size: PreviewSizeSpec | None
    database: str
    database_bytes: int
    live_release: PreviewRelease | None
    latest_release: PreviewRelease | None
    last_deployed_at: datetime | None

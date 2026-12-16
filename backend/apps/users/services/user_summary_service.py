"""Account-wide rollup surfaced on `/api/auth/me/`."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.users.services.user_stats_service import UserStatsService
from apps.users.services.user_summary import UserSummary

if TYPE_CHECKING:
    from apps.users.models import CustomUser


class UserSummaryService:
    def __init__(self, *, stats: UserStatsService | None = None) -> None:
        self._stats = stats or UserStatsService()

    def build_for(self, user: 'CustomUser', *, organization_id=None) -> UserSummary:
        """Account-wide, or one workspace's when `organization_id` is
        set: the workspace home shows the work done in the workspace."""
        return UserSummary(stats=self._stats.get_stats_for(user, organization_id=organization_id))

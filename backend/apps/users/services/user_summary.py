from __future__ import annotations

from dataclasses import dataclass

from apps.users.services.user_stats_service import UserStats

__all__ = ['UserSummary']


@dataclass(frozen=True, slots=True)
class UserSummary:
    stats: UserStats

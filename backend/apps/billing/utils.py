"""Small billing helpers shared across the app."""

from __future__ import annotations

from datetime import datetime, timezone as dt_timezone

from utils.plural import plural

__all__ = ['from_timestamp', 'plan_allowance']


def from_timestamp(ts) -> datetime | None:
    """A vendor's Unix timestamp as a UTC datetime; None for none."""
    if ts in (None, 0):
        return None
    return datetime.fromtimestamp(int(ts), tz=dt_timezone.utc)


def plan_allowance(plan) -> str:
    """What a plan gives each month, in a phrase: "250 credits a month
    and no live previews". A plan with no preview cap leaves previews out."""
    credits = f'{plan.monthly_credits:,} credits a month'
    if plan.max_live_previews is None:
        return credits
    if plan.max_live_previews == 0:
        return f'{credits} and no live previews'
    return f"{credits} and {plural(plan.max_live_previews, 'live preview')} at once"

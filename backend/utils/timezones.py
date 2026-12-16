"""IANA timezone helpers.

Timezone columns across the codebase (`CustomUser.timezone`,
`Organization.timezone`) hold an IANA name or a blank string meaning
"unknown". Resolving that string to a `ZoneInfo` — blank or invalid
falling back to UTC — was copy-pasted in several places (the clock
prompt section, the planning scheduler, the availability tool). This
module is the single seam for that resolution so the fallback rule
lives in one place.
"""

from __future__ import annotations

from datetime import date as date_cls
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

DEFAULT_TIMEZONE = 'UTC'
_UTC = ZoneInfo(DEFAULT_TIMEZONE)


def resolve_zone(name: str | None) -> ZoneInfo:
    """Resolve an IANA name to a `ZoneInfo`, falling back to UTC when
    the name is blank or unknown. Never raises."""
    candidate = (name or '').strip()
    if not candidate:
        return _UTC
    try:
        return ZoneInfo(candidate)
    except (ZoneInfoNotFoundError, ValueError):
        return _UTC


def is_valid_zone(name: str) -> bool:
    """True when `name` is a resolvable IANA timezone. Use in
    serializers to reject bad input rather than silently coercing to
    UTC the way `resolve_zone` does."""
    try:
        ZoneInfo(name)
    except (ZoneInfoNotFoundError, ValueError):
        return False
    return True


def day_bounds_utc(day: date_cls, tz_name: str | None) -> tuple[datetime, datetime]:
    """UTC half-open window `[start, end)` covering the local calendar
    day `day` in `tz_name`. Both bounds are derived from local midnights
    (not `start + 24h`) so the window stays correct across a DST shift.
    Blank / invalid `tz_name` resolves to UTC."""
    tz = resolve_zone(tz_name)
    start_local = datetime.combine(day, time.min, tzinfo=tz)
    end_local = datetime.combine(day + timedelta(days=1), time.min, tzinfo=tz)
    return start_local.astimezone(_UTC), end_local.astimezone(_UTC)


def local_date(now: datetime, tz_name: str | None) -> date_cls:
    """The local calendar date at `now` in `tz_name` (UTC when blank /
    invalid)."""
    return now.astimezone(resolve_zone(tz_name)).date()


def normalize_zone_name(name: str | None) -> str:
    """Canonical IANA name for a stored timezone value — blank or
    invalid collapses to `'UTC'`. Use this as the cohort key so all
    unknown-timezone rows bucket together under one name."""
    candidate = (name or '').strip()
    if not candidate:
        return DEFAULT_TIMEZONE
    try:
        ZoneInfo(candidate)
    except (ZoneInfoNotFoundError, ValueError):
        return DEFAULT_TIMEZONE
    return candidate

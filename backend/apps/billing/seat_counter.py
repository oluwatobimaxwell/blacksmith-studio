from __future__ import annotations

from datetime import datetime

__all__ = ['SeatCounter']


class SeatCounter:
    """What takes a seat in a kind of workspace. Here nothing does."""

    #: Whether someone invited takes one at once.
    invite_takes_one: bool = False

    def taken(self, organization, *, month_start: datetime) -> int:
        """How many are taken now, or in the billing month that began at `month_start`."""
        return 0

    def renewal_takes_one(self, enrollment) -> bool:
        """Whether a lapsed invite sent again takes one."""
        return self.invite_takes_one

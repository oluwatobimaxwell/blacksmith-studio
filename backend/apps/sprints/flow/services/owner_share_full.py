"""`OwnerShareFull` — new work refused Build while its owner has their share waiting in Deploy (`OwnerHasShare`). The
ticket waits in Build's queue; another owner's ticket behind it may still go in."""

from __future__ import annotations

from apps.sprints.flow.services.no_room import NoRoom

__all__ = ['OwnerShareFull']


class OwnerShareFull(NoRoom):
    FILLS_STAGE = False

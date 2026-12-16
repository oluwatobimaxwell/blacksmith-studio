"""`MeetingState` — where a sprint's kickoff or retro stands, for the road map.

Unlike `KickoffState`, a call under way is `live`, not held: the road
map offers a way to join it."""

from __future__ import annotations

from django.db import models

__all__ = ['MeetingState']


class MeetingState(models.TextChoices):
    #: No call: the sprint is not open yet, or its call was cancelled.
    NONE = 'none', 'None'
    SCHEDULED = 'scheduled', 'Scheduled'
    #: Booked, but its sprint opens only once the sprints before it are done.
    LOCKED = 'locked', 'Locked'
    #: Under way now, and open to join.
    LIVE = 'live', 'Live'
    HELD = 'held', 'Held'
    MISSED = 'missed', 'Missed'

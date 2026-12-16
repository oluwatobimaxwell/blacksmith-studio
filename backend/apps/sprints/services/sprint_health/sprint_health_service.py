"""`SprintHealthService` — whether a running sprint is on track."""

from __future__ import annotations

from datetime import date

from django.utils import timezone

from apps.sprints.models import Sprint, SprintStatus
from apps.sprints.utils.enums import KickoffState, SprintHealth
from apps.sprints.services.sprint_health.kickoff_reading import KickoffReading

__all__ = ['SprintHealthService']


class SprintHealthService:
    """Progress against the time gone, and the kickoff. The thresholds are
    here, named, so product can tune them in one place.

    Checked in order, first match wins: nothing moved, then too little
    done too late, then behind the clock or a missed kickoff."""

    #: Share of the sprint gone before an untouched board reads "not started".
    NOT_STARTED_AFTER = 0.2
    #: How far behind the clock progress may fall before it is at risk.
    AT_RISK_LAG = 0.25
    #: Share of the sprint gone, and share done below which it is off track.
    OFF_TRACK_AFTER = 0.7
    OFF_TRACK_DONE_BELOW = 0.25
    #: How much a task in flight counts towards progress.
    IN_FLIGHT_WEIGHT = 0.5

    def compute(self, sprint: Sprint, today: date | None = None) -> str | None:
        """None for a sprint that is not running."""
        if sprint.status != SprintStatus.ACTIVE:
            return None
        elapsed = self.elapsed(sprint, today or timezone.localdate())
        stats = sprint.task_stats()
        in_scope = stats['total'] - stats['draft'] - stats['cancelled']
        done = stats['completed'] / in_scope if in_scope else 0.0
        in_flight = (
            stats['in_progress'] + stats['in_review'] + stats['walkthrough'] + stats['qa'] + stats['design_review']
        ) / in_scope if in_scope else 0.0
        moved = in_scope - stats['todo'] if in_scope else 0

        if moved == 0 and elapsed >= self.NOT_STARTED_AFTER:
            return SprintHealth.NOT_STARTED
        if elapsed >= self.OFF_TRACK_AFTER and done < self.OFF_TRACK_DONE_BELOW:
            return SprintHealth.OFF_TRACK
        if done + self.IN_FLIGHT_WEIGHT * in_flight < elapsed - self.AT_RISK_LAG:
            return SprintHealth.AT_RISK
        if KickoffReading.of(sprint) == KickoffState.MISSED:
            return SprintHealth.AT_RISK
        return SprintHealth.ON_TRACK

    @staticmethod
    def elapsed(sprint: Sprint, today: date) -> float:
        """Share of the sprint's days gone, counting today: day 10 of 15 is 10/15."""
        length = (sprint.end_date - sprint.start_date).days + 1
        gone = (today - sprint.start_date).days + 1
        return min(max(gone / length, 0.0), 1.0) if length > 0 else 1.0

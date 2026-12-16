"""`BlueprintJourney` — a blueprint project's road, one stop open at a time."""

from __future__ import annotations

from functools import cached_property

from django.db.models import Count, Q
from django.utils import timezone

from apps.sprints.models import Sprint, SprintStatus, TaskStatus
from apps.sprints.utils.enums import JourneyStopKind
from apps.sprints.services.journey.journey_stop import JourneyStop

__all__ = ['BlueprintJourney']


class BlueprintJourney:
    """Every sprint is three stops in order, its kickoff, its stage and its
    retro, and the road is every sprint's stops one after another. The
    first stop not done is where the developer is: it is open, everything
    before it is done, and everything after it is locked.

    - A kickoff or retro is done once held. One with no call booked has
      nothing to hold and is passed; a missed or cancelled one is not,
      and waits to be booked again and held.
    - A stage is done once its sprint is completed or every task in it is
      done, or once its retro's time has come, as the retro carries
      whatever is unfinished over.
    """

    FINISHED = (SprintStatus.COMPLETED, SprintStatus.ARCHIVED)
    CLOSED_TASKS = (TaskStatus.DONE, TaskStatus.CANCELLED)

    def __init__(self, project) -> None:
        self.project = project

    @classmethod
    def of(cls, project) -> BlueprintJourney | None:
        """The road for a blueprint project. None for any other project."""
        return cls(project) if project.is_blueprint_project else None

    @cached_property
    def stops(self) -> list[JourneyStop]:
        sprints = (
            Sprint.objects.filter(project_id=self.project.pk)
            .exclude(status=SprintStatus.DRAFT)
            .select_related('kickoff_call', 'retro_call')
            .annotate(open_tasks=Count('tasks', filter=~Q(tasks__status__in=self.CLOSED_TASKS)), all_tasks=Count('tasks'))
            .order_by('number')
        )
        return [
            stop
            for sprint in sprints
            for stop in (
                JourneyStop(sprint, JourneyStopKind.KICKOFF, self._held(sprint, sprint.kickoff_call)),
                JourneyStop(sprint, JourneyStopKind.STAGE, self._shipped(sprint)),
                JourneyStop(sprint, JourneyStopKind.RETRO, self._held(sprint, sprint.retro_call)),
            )
        ]

    @cached_property
    def here(self) -> JourneyStop | None:
        """The one open stop. None once every stop is done."""
        return next((stop for stop in self.stops if not stop.is_done), None)

    def waiting_on(self) -> str:
        """What the open stop needs before the road moves on, said after
        "opens once"."""
        return self.here.waiting_on() if self.here else 'the work before it is done'

    def is_locked(self, sprint_id, kind: JourneyStopKind) -> bool:
        """Whether a sprint's stop lies past the one open now."""
        if self.here is None:
            return False
        here = self.stops.index(self.here)
        return any(
            position > here
            for position, stop in enumerate(self.stops)
            if stop.sprint.pk == sprint_id and stop.kind == kind
        )

    def is_previewing(self, sprint_id) -> bool:
        """Whether the road is at this sprint's kickoff: its work is still
        locked, but it can be read ahead of the meeting."""
        here = self.here
        return bool(here and here.kind == JourneyStopKind.KICKOFF and here.sprint.pk == sprint_id)

    def _held(self, sprint, call) -> bool:
        from apps.ai.models import CallStatus

        return sprint.status == SprintStatus.ARCHIVED or call is None or call.status == CallStatus.COMPLETED

    def _shipped(self, sprint) -> bool:
        if sprint.status in self.FINISHED:
            return True
        if sprint.all_tasks and not sprint.open_tasks:
            return True
        retro = sprint.retro_call
        return bool(retro and retro.scheduled_at and retro.scheduled_at <= timezone.now())

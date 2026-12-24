"""`SprintLive` — what a recorded change touched, sent to the project's tabs."""

from __future__ import annotations

import logging
from typing import Any

from django.utils import timezone

from apps.sprints.models import Sprint, SprintEvent, SprintStatus, Task
from apps.sprints.services.live.task_live import TaskLive

__all__ = ['SprintLive']

logger = logging.getLogger(__name__)

#: How much of a feed is sent: its newest page, as the page first loads it.
FEED_PAGE = 20


class SprintLive:
    """Every change to a sprint or its tickets is recorded as one
    `SprintEvent`. Once it commits, this sends what a tab shows that the
    change could have moved, each part whole, so a tab shows the newest
    it has rather than patching what it holds:

    - `sprints`: the project's sprints, which the sprint page, the lists
      and the counts all read;
    - `pulse`: the sprint's team pulse;
    - `activity`: the newest page of the sprint's feed, and the ticket's;
    - the sprint's tickets, on `task_live`;
    - on a Flow board, its columns and waits (`FlowBoardLive`), and a pull
      asked for if it fills Build on its own (`FlowAutoPull`).

    Each part is sent on its own, so one failing does not keep the rest
    from the tabs.
    """

    def recorded(self, event_id: Any) -> None:
        event = SprintEvent.objects.select_related('sprint__project', 'task').get(pk=event_id)
        sprint = event.sprint
        # A draft is the plan's alone: nobody else sees it until it is committed.
        if sprint is None or sprint.status == SprintStatus.DRAFT:
            return
        project_id = sprint.project_id
        for send in (
            lambda: self._sprints(project_id),
            lambda: self._pulse(project_id, sprint),
            lambda: self._activity(project_id, event),
            lambda: self._tickets(event),
            lambda: self._flow_board(sprint),
            lambda: self._flow_pull(sprint),
        ):
            try:
                send()
            except Exception:
                logger.warning('sprint: could not send what %s changed', event.pk, exc_info=True)

    @staticmethod
    def _flow_board(sprint: Sprint) -> None:
        from apps.sprints.flow.services import FlowBoardLive

        FlowBoardLive().publish(sprint.project)

    @staticmethod
    def _flow_pull(sprint: Sprint) -> None:
        """Any change to a ticket can make work ready or free room in Build: unblocked, deleted, given an owner."""
        from apps.sprints.flow.services.flow_auto_pull import FlowAutoPull

        FlowAutoPull.wake(sprint.project)

    def road_moved(self, project: Any) -> None:
        """A meeting held on a blueprint project opens work no ticket's own
        change would announce: the sprints, and the tickets of the one the
        road is now at. Never raises."""
        from apps.sprints.services.journey import BlueprintJourney

        try:
            journey = BlueprintJourney.of(project)
            if journey is None or journey.here is None:
                return
            self._sprints(project.pk)
            TaskLive().publish_sprint(journey.here.sprint.pk)
        except Exception:
            logger.warning('sprint: could not send what moved on %s', project.pk, exc_info=True)

    @staticmethod
    def _sprints(project_id: Any) -> None:
        from apps.realtime_v2 import RealtimeBus
        from apps.sprints.serializers import SprintSerializer

        sprints = Sprint.objects.filter(project_id=project_id).committed().prefetch_related('members', 'members__user')
        RealtimeBus.sprint.publish(
            project_id,
            'sprints',
            project_id=str(project_id),
            at=timezone.now().isoformat(),
            sprints=SprintSerializer(sprints, many=True).data,
        )

    @staticmethod
    def _pulse(project_id: Any, sprint: Sprint) -> None:
        from apps.realtime_v2 import RealtimeBus
        from apps.sprints.serializers import TeamMemberPulseSerializer
        from apps.sprints.services.sprint.team_pulse_service import TeamPulseService

        RealtimeBus.sprint.publish(
            project_id,
            'pulse',
            sprint_id=str(sprint.pk),
            members=TeamMemberPulseSerializer(TeamPulseService.get_pulse(sprint), many=True).data,
        )

    def _activity(self, project_id: Any, event: SprintEvent) -> None:
        from apps.realtime_v2 import RealtimeBus

        RealtimeBus.sprint.publish(
            project_id,
            'activity',
            sprint_id=str(event.sprint_id),
            task_id=str(event.task_id) if event.task_id else None,
            sprint_feed=self._feed(SprintEvent.objects.filter(sprint_id=event.sprint_id)),
            task_feed=self._feed(SprintEvent.objects.filter(task_id=event.task_id)) if event.task_id else None,
        )

    @staticmethod
    def _feed(events) -> dict[str, Any]:
        """The newest page, and how many there are, as the feed endpoints answer."""
        from apps.sprints.serializers import TaskActivityEventSerializer

        page = events.select_related('actor_user', 'task').order_by('-created_at')[:FEED_PAGE]
        return {'count': events.count(), 'results': TaskActivityEventSerializer(page, many=True).data}

    @staticmethod
    def _tickets(event: SprintEvent) -> None:
        """The ticket it changed, alone, and every ticket on each sprint the
        change touched: the one it was recorded on, and the one a ticket was
        carried over to."""
        live = TaskLive()
        sprints = {str(event.sprint_id)}
        moved_to = (event.payload or {}).get('to_sprint_id')
        if moved_to:
            sprints.add(str(moved_to))
        current = (
            Task.objects.filter(pk=event.task_id).values_list('sprint_id', flat=True).first() if event.task_id else None
        )
        if current:
            # Sends the ticket and its sprint's list together.
            live.publish(event.task_id)
            sprints.discard(str(current))
        for sprint_id in sorted(sprints):
            live.publish_sprint(sprint_id)

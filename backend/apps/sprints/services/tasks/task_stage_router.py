"""`TaskStageRouter` — moving a ticket through the checks after its code is written, as each one is passed.

The way through depends on the project's delivery mode (`StageRoutes`): on sprints each check is a status with a lane
of its own; on Flow a stage is one status and its checks are passed inside it, Test waiting for CI as well. The router
is the one way in for the checks reporting back, and does the moving; a stage with no room keeps the ticket where it is
until there is.
"""

from __future__ import annotations

import logging
from functools import partial
from typing import Callable

from django.db import transaction

from apps.sprints.models import Task
from apps.sprints.flow.services import FlowBoardLive, FlowEntry, StageFull
from apps.sprints.services.tasks.stage_routes.stage_routes import StageRoutes

__all__ = ['TaskStageRouter']

logger = logging.getLogger(__name__)


class TaskStageRouter:
    def refusal_to_enter(self, task: Task, status: str) -> str:
        """Why the ticket may not be moved into `status` by hand yet, or '' when it may."""
        return StageRoutes.of(task).refusal_to_enter(task, status)

    def reopened(self, task: Task) -> str:
        """Where an accepted ticket goes back to."""
        return StageRoutes.of(task).reopened(task)

    def after_review(self, task: Task, *, approved: bool) -> None:
        """An approved code review sends each ticket in review on its pull request on: the one reviewed, and the
        others a chat's pull request carries with it."""
        if approved:
            self._leave_review(task, reviewed=True)

    def after_ci(self, pr) -> None:
        """CI reported on a pull request: where tickets wait for it, its reviewed ones may move on."""
        ticket = (
            Task.objects.filter(sprint__project_id=pr.project_id, github_pr_number=pr.pr_number)
            .select_related('sprint__project')
            .first()
        )
        if ticket is not None and StageRoutes.of(ticket).WAITS_FOR_CI:
            self._leave_review(ticket, reviewed=False)

    def _leave_review(self, task: Task, *, reviewed: bool) -> None:
        """The tickets in review on `task`'s pull request on to their next check: `reviewed` when the approval is what
        just happened, so it need not be asked about."""
        from apps.sprints.services.tasks.pull_request_tickets import PullRequestTickets

        route = StageRoutes.of(task)
        for ticket in PullRequestTickets.of(task, statuses=(route.REVIEWING,)):
            self._advance(ticket, partial(route.after_review, just_reviewed=reviewed))

    def after_qa(self, task: Task) -> None:
        """Every test case passed: on, where the route says."""
        self._advance(task, StageRoutes.of(task).past_qa)

    def back_to_work(self, task: Task) -> None:
        """More for the teammate to do on a ticket waiting on a check: it is being worked again."""
        self._advance(task, StageRoutes.of(task).sent_back)

    def _advance(self, task: Task, where: Callable[[Task], str | None]) -> None:
        """A check's move, decided under the board's lock: only while the ticket is still where it was when the check
        was read, and with the route asked again then, on the pull request, review, CI and test cases as they are."""
        expected = task.status
        with transaction.atomic():
            FlowEntry.lock(task)
            if task.status != expected:
                return
            self.move(task, where(task))

    @staticmethod
    def move(task: Task, status: str | None) -> None:
        """The work moving on by itself, as the staff agent: through a check passing, or its pull request merging on
        GitHub. `force`: not somebody shuffling cards, and it holds on a sprint that has ended."""
        if status is None or status == task.status:
            return
        from apps.ai.team_duties import TeamDuties
        from apps.sprints.services.actor import ActorContext
        from apps.sprints.services.tasks.task_service import TaskService

        try:
            TaskService().set_task_status(
                actor=ActorContext(user=task.sprint.project.user, agent_slug=TeamDuties.reviewer_slug()),
                task=task,
                status=status,
                force=True,
            )
        except StageFull as full:
            logger.info('stages: ticket %s waits for room in %s: %s', task.pk, full.stage, full.said)
            transaction.on_commit(lambda: FlowBoardLive().publish(task.sprint.project))
            return
        logger.info('stages: ticket %s moved to %s', task.pk, status)

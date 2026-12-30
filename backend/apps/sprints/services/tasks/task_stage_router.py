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
        """A code review's verdict, for each ticket in review on its pull request: the one reviewed, and the others a
        chat's pull request carries with it. Approved, on to their next check; changes asked for, where the route
        sends them."""
        route = StageRoutes.of(task)
        self._each_in_review(task, partial(route.after_review, just_reviewed=True) if approved else route.sent_back)

    def after_push(self, task: Task, pr) -> None:
        """The ticket's pull request was pushed to after the review approved it: the new commits are reviewed before it
        can close or merge, by the ticket going back to review where its route has a stage for that, else where it is."""
        from apps.github.services.code_review import ReviewFreshness

        if not ReviewFreshness.is_stale(task, pr=pr):
            return
        route = StageRoutes.of(task)
        if route.pushed(task) is None:
            ReviewFreshness.review_again(task)
            return
        self._advance(task, route.pushed)

    def after_ci(self, pr) -> None:
        """CI reported on a pull request: where tickets wait for it, its reviewed ones may move on."""
        ticket = (
            Task.objects.filter(sprint__project_id=pr.project_id, github_pr_number=pr.pr_number)
            .select_related('sprint__project')
            .first()
        )
        if ticket is None:
            return
        route = StageRoutes.of(ticket)
        if route.WAITS_FOR_CI:
            self._each_in_review(ticket, partial(route.after_review, just_reviewed=False))

    def _each_in_review(self, task: Task, where: Callable[[Task], str | None]) -> None:
        """Each ticket in review on `task`'s pull request moved where `where` says."""
        from apps.sprints.services.tasks.pull_request_tickets import PullRequestTickets

        for ticket in PullRequestTickets.of(task, statuses=(StageRoutes.of(task).REVIEWING,)):
            self._advance(ticket, where)

    def settle(self, task: Task) -> None:
        """A ticket in review with no review on its way (none on its plan, or its head reviewed already): on, where its
        review and CI stand now. One still waiting on CI moves when CI reports (`after_ci`)."""
        self._advance(task, StageRoutes.of(task).past_review)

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

    @classmethod
    def move(cls, task: Task, status: str | None) -> None:
        """The work moving on by itself (`carry`). A stage with no room leaves the ticket where it is, shown on the
        board as waiting, and its next pull moves it once there is (`PullPastCheck`)."""
        if status is None or status == task.status:
            return
        try:
            cls.carry(task, status)
        except StageFull as full:
            logger.info('stages: ticket %s waits for room in %s: %s', task.pk, full.stage, full.said)
            transaction.on_commit(lambda: FlowBoardLive().publish(task.sprint.project))
            return
        logger.info('stages: ticket %s moved to %s', task.pk, status)

    @staticmethod
    def carry(task: Task, status: str) -> None:
        """The work moving on by itself, as the staff agent: through a check passing, or its pull request merging on
        GitHub. With `force`, as it is not somebody shuffling cards: past the checks a person's move waits on, on a
        sprint that has ended too, and back into a full stage. Raises `StageFull` when a stage ahead has no room."""
        from apps.ai.team_duties import TeamDuties
        from apps.sprints.services.actor import ActorContext
        from apps.sprints.services.tasks.task_service import TaskService

        TaskService().set_task_status(
            actor=ActorContext(user=task.sprint.project.user, agent_slug=TeamDuties.reviewer_slug()),
            task=task,
            status=status,
            force=True,
        )

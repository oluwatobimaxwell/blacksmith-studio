"""Tickets in Test from before Review was its own stage: one still waiting on its review or CI moves to Review and its
review is queued; one past them stays in Test; run again, nothing moves twice."""

from __future__ import annotations

from unittest import mock

from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.services.review_stage_catch_up import ReviewStageCatchUp
from apps.sprints.models import TaskStatus
from apps.sprints.services.tasks.stage_routes.flow_stage_route import FlowStageRoute


class ReviewStageCatchUpTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.placeholder_actions()
        self.waiting = self.ticket(TaskStatus.TEST)
        self.reviewed = self.ticket(TaskStatus.TEST)
        where = {self.waiting.pk: TaskStatus.REVIEW, self.reviewed.pk: TaskStatus.TEST}
        patch = mock.patch.object(FlowStageRoute, 'check_stage', side_effect=lambda task: where[task.pk])
        patch.start()
        self.addCleanup(patch.stop)

    def catch_up(self) -> int:
        with self.captureOnCommitCallbacks(execute=True):
            return ReviewStageCatchUp().run()

    def test_should_move_a_ticket_still_waiting_on_its_review_to_review_and_queue_it(self) -> None:
        self.assertEqual(self.catch_up(), 1)

        self.waiting.refresh_from_db()
        self.assertEqual(self.waiting.status, TaskStatus.REVIEW)
        self.assertTrue(self.waiting.flow_action_runs.filter(action='QueueReview').exists())

    def test_should_leave_a_ticket_past_its_review_in_test(self) -> None:
        self.catch_up()

        self.reviewed.refresh_from_db()
        self.assertEqual(self.reviewed.status, TaskStatus.TEST)

    def test_should_move_nothing_twice(self) -> None:
        self.catch_up()

        self.assertEqual(self.catch_up(), 0)

"""Where a workspace whose trial ended stops sprint work: every plan
includes code review, so an ended trial is what leaves a ticket
unreviewed."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase, override_settings

from apps.billing.__tests__.factories import expire_workspace
from apps.billing.exceptions import WorkspaceExpired
from apps.github.services.code_review import ReviewDispatch

from apps.sprints.models import TaskRun, TaskRunState, TaskStatus
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.tasks.task_service import TaskService
from apps.sprints.services.__tests__._factories import actor_for, seed_teammate_task


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class SprintPlanGateTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()

    def test_should_refuse_to_queue_a_review_once_the_trial_has_ended(self) -> None:
        expire_workspace(self.project.organization)

        with mock.patch('apps.ai.tasks.run_task_pr_review.delay') as delay:
            with self.assertRaises(WorkspaceExpired):
                ReviewDispatch.review(self.task)

        delay.assert_not_called()

    def test_should_not_answer_a_review_thread_once_the_trial_has_ended(self) -> None:
        expire_workspace(self.project.organization)

        with mock.patch('apps.ai.tasks.run_task_pr_reply.delay') as delay:
            ReviewDispatch.reply(self.task)

        delay.assert_not_called()


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class NoCodeReviewTests(TestCase):
    """Once the trial has ended nobody reviews, so nothing waits on it."""

    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        self.task.status = TaskStatus.IN_PROGRESS
        self.task.github_pr_number = 31
        self.task.save(update_fields=['status', 'github_pr_number'])
        expire_workspace(self.project.organization)

    def move(self, status: str):
        return TaskService().set_task_status(actor=actor_for(self.user), task=self.task, status=status)

    def test_should_refuse_in_review_with_the_402(self) -> None:
        with self.assertRaises(WorkspaceExpired):
            self.move(TaskStatus.IN_REVIEW)

        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.IN_PROGRESS)

    def test_should_close_a_ticket_with_a_pull_request_without_a_review(self) -> None:
        with mock.patch(
            'apps.sprints.flow.lifecycle.status_change.done_gates.DoneGates.open_pr_warning', return_value=None
        ):
            self.move(TaskStatus.DONE)

        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.DONE)

    def test_should_tell_the_ticket_why_it_has_no_review(self) -> None:
        from types import SimpleNamespace

        from apps.sprints.serializers import TaskSerializer

        payload = TaskSerializer(self.task, context={'request': SimpleNamespace(user=self.user)}).data

        review = payload['capabilities']['can_request_review']
        self.assertFalse(review['state'])
        self.assertIn('Your trial has ended', review['reason'])

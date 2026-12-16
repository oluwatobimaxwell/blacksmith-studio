"""Taking back accepting a ticket: where it goes, and when it cannot."""

from __future__ import annotations


from django.test import TestCase
from rest_framework.test import APIClient

from apps.github.models import PullRequest, PullRequestStatus

from apps.sprints.models import SprintStatus, TaskDomain, TaskStatus
from apps.sprints.services import TaskMutationError, TaskService
from apps.sprints.services.__tests__._factories import actor_for, seed_teammate_task


class TaskReopenTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        self._set(status=TaskStatus.DONE)

    def _set(self, **fields) -> None:
        type(self.task).objects.filter(pk=self.task.pk).update(**fields)
        self.task = type(self.task).objects.select_related('sprint__project').get(pk=self.task.pk)

    def _project(self, **fields) -> None:
        type(self.project).objects.filter(pk=self.project.pk).update(**fields)
        self._set()

    def _reopen(self):
        return TaskService().reopen(actor=actor_for(self.user), task=self.task)

    def _pr(self, status: str = PullRequestStatus.OPEN) -> None:
        PullRequest.objects.create(project=self.project, task=self.task, pr_number=12, status=status)
        self._set(github_pr_number=12)

    def test_should_go_back_to_design_review_when_the_ticket_had_one(self) -> None:
        self._project(design_review_enabled=True, qa_enabled=True)
        self._set(domain=TaskDomain.FRONTEND)

        self.assertEqual(self._reopen().status, TaskStatus.DESIGN_REVIEW)

    def test_should_go_back_to_qa_when_that_was_its_last_check(self) -> None:
        self._project(qa_enabled=True)

        self.assertEqual(self._reopen().status, TaskStatus.QA)

    def test_should_go_back_to_review_when_that_was_its_last_check(self) -> None:
        self._pr()

        self.assertEqual(self._reopen().status, TaskStatus.IN_REVIEW)

    def test_should_go_back_to_work_without_a_pull_request(self) -> None:
        self.assertEqual(self._reopen().status, TaskStatus.IN_PROGRESS)

    def test_should_clear_when_it_was_accepted(self) -> None:
        self._set(completed_at='2026-11-16T10:00Z')

        self.assertIsNone(self._reopen().completed_at)

    def test_should_refuse_once_the_pull_request_is_merged(self) -> None:
        self._pr(PullRequestStatus.MERGED)

        with self.assertRaisesMessage(TaskMutationError, 'merged'):
            self._reopen()

    def test_should_refuse_on_a_sprint_that_is_not_running(self) -> None:
        type(self.task.sprint).objects.filter(pk=self.task.sprint_id).update(status=SprintStatus.COMPLETED)
        self._set()

        with self.assertRaisesMessage(TaskMutationError, 'not running'):
            self._reopen()

    def test_should_refuse_a_ticket_not_accepted(self) -> None:
        self._set(status=TaskStatus.IN_REVIEW)

        with self.assertRaisesMessage(TaskMutationError, 'not accepted'):
            self._reopen()

    def test_should_reopen_for_the_owner_through_the_endpoint(self) -> None:
        client = APIClient()
        client.force_authenticate(self.user)

        answer = client.post(f'/api/tasks/{self.task.pk}/reopen/')

        self.assertEqual(answer.status_code, 200)
        self.assertEqual(answer.json()['status'], TaskStatus.IN_PROGRESS)

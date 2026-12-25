"""A Flow ticket with an open pull request reaches Done only by merging it: a status change on its own never makes
unmerged work look shipped. One with no pull request, or one GitHub merged, closes as before."""

from __future__ import annotations

from unittest import mock

from apps.github.models import PullRequest
from apps.github.models.pull_request import PullRequestStatus
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.models import TaskStatus
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.tasks.task_service import TaskService

GATES = 'apps.sprints.flow.lifecycle.status_change.done_gates.DoneGates.check'


class FlowDoneTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)

    def with_pr(self, status: str):
        ticket = self.ticket(TaskStatus.DEPLOY, github_pr_number=21)
        PullRequest.objects.create(
            project=self.project, task=ticket, pr_number=21, repo_full_name='acme/atlas', head_branch='t', status=status
        )
        return ticket

    def test_should_refuse_done_for_a_ticket_whose_pull_request_is_open(self) -> None:
        ticket = self.with_pr(PullRequestStatus.OPEN)

        with mock.patch(GATES, return_value=None):
            with self.assertRaisesMessage(TaskMutationError, 'pull request #21 is still open'):
                TaskService().set_task_status(actor=self.actor, task=ticket, status=TaskStatus.DONE)

        ticket.refresh_from_db()
        self.assertEqual(ticket.status, TaskStatus.DEPLOY)

    def test_should_close_it_as_part_of_merging(self) -> None:
        ticket = self.with_pr(PullRequestStatus.OPEN)

        with mock.patch(GATES, return_value=None):
            TaskService().set_task_status(actor=self.actor, task=ticket, status=TaskStatus.DONE, merging=True)

        ticket.refresh_from_db()
        self.assertEqual(ticket.status, TaskStatus.DONE)

    def test_should_close_a_ticket_github_merged_already(self) -> None:
        ticket = self.with_pr(PullRequestStatus.MERGED)

        TaskService().set_task_status(actor=self.actor, task=ticket, status=TaskStatus.DONE)

        ticket.refresh_from_db()
        self.assertEqual(ticket.status, TaskStatus.DONE)

    def test_should_close_a_ticket_with_no_pull_request(self) -> None:
        ticket = self.ticket(TaskStatus.DEPLOY)

        with mock.patch(GATES, return_value=None):
            TaskService().set_task_status(actor=self.actor, task=ticket, status=TaskStatus.DONE)

        ticket.refresh_from_db()
        self.assertEqual(ticket.status, TaskStatus.DONE)

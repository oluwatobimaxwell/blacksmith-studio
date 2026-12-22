"""On Flow: a ticket leaves Test for Deploy once the review and CI have passed, a full Deploy keeps it in Test, and work
sent back goes to Build."""

from __future__ import annotations

from unittest import mock

from apps.github.models import PullRequest
from apps.github.models.pull_request import PullRequestStatus
from apps.sprints.models import TaskStatus
from apps.sprints.services.__tests__._flow_case import FlowCase
from apps.sprints.services.tasks.stage_routes.stage_route import StageRoute
from apps.sprints.services.tasks.task_stage_router import TaskStageRouter


class FlowStageRouterTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)
        self.router = TaskStageRouter()

    def reviewed(self, *, ci: str):
        """A ticket in review, its pull request's CI `ci`: running, failed or passed."""
        number = PullRequest.objects.count() + 1
        ticket = self.ticket(TaskStatus.TEST, github_pr_number=number)
        pr = PullRequest.objects.create(
            project=self.project,
            task=ticket,
            pr_number=number,
            repo_full_name='acme/atlas',
            head_branch=f'feat/{number}',
            status=PullRequestStatus.OPEN,
            checks=[{'name': 'tests', 'result': ci, 'url': '', 'started_at': None, 'completed_at': None}],
        )
        return ticket, pr

    def status(self, ticket) -> str:
        ticket.refresh_from_db()
        return ticket.status

    def test_should_keep_an_approved_ticket_in_test_while_ci_runs_and_move_it_once_ci_passes(self) -> None:
        ticket, pr = self.reviewed(ci='running')

        self.router.after_review(ticket, approved=True)
        self.assertEqual(self.status(ticket), TaskStatus.TEST)

        PullRequest.objects.filter(pk=pr.pk).update(checks=[{'name': 'tests', 'result': 'passed'}])
        with mock.patch.object(StageRoute, 'review_passed', return_value=True):
            self.router.after_ci(PullRequest.objects.get(pk=pr.pk))
        self.assertEqual(self.status(ticket), TaskStatus.DEPLOY)

    def test_should_send_a_reviewed_and_tested_ticket_to_deploy(self) -> None:
        ticket, _ = self.reviewed(ci='passed')

        self.router.after_review(ticket, approved=True)

        self.assertEqual(self.status(ticket), TaskStatus.DEPLOY)

    def test_should_keep_it_in_test_while_deploy_is_full(self) -> None:
        # Two people: Deploy holds four, all the other person's.
        self.fill(TaskStatus.DEPLOY, 4, owner=self.people(2)[1])
        ticket, _ = self.reviewed(ci='passed')

        self.router.after_review(ticket, approved=True)

        self.assertEqual(self.status(ticket), TaskStatus.TEST)

    def test_should_send_work_waiting_in_deploy_back_to_build(self) -> None:
        ticket = self.ticket(TaskStatus.DEPLOY)

        self.router.back_to_work(ticket)

        self.assertEqual(self.status(ticket), TaskStatus.BUILD)

    def test_should_keep_changes_the_review_asked_for_in_test(self) -> None:
        ticket, _ = self.reviewed(ci='passed')

        self.router.back_to_work(ticket)

        self.assertEqual(self.status(ticket), TaskStatus.TEST)

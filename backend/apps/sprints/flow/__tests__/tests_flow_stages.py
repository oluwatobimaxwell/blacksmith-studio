"""On Flow: a ticket leaves Review once the review and CI have passed on the latest commit, for Test, or for Deploy with
nothing to test; a full stage keeps it waiting; changes asked for and work sent back go to Build; a push after the
review passed takes it back to Review."""

from __future__ import annotations

from unittest import mock

from django.utils import timezone

from apps.github.models import PullRequest, ReviewResult, ReviewRound
from apps.github.models.pull_request import PullRequestStatus
from apps.github.services.code_review import ReviewPlan
from apps.sprints.models import DesignReviewResult, QaCaseResult, Task, TaskStatus
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.services.checks.design_review_service import DesignReviewService
from apps.sprints.services.checks.qa_checklist_service import QaChecklistService
from apps.sprints.services.tasks.pull_request_tickets import PullRequestTickets
from apps.sprints.services.tasks.task_stage_router import TaskStageRouter


class FlowStageRouterTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)
        self.router = TaskStageRouter()

    def reviewed(self, *, ci: str):
        """A ticket in Review, its pull request's CI `ci`: running, failed or passed."""
        number = PullRequest.objects.count() + 1
        ticket = self.ticket(TaskStatus.REVIEW, github_pr_number=number)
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

    @staticmethod
    def approve(pr) -> None:
        """The code review approved the pull request's head."""
        PullRequest.objects.filter(pk=pr.pk).update(head_sha='a' * 40)
        ReviewRound.objects.create(
            pull_request=pr, commit_sha='a' * 40, posted_at=timezone.now(), result=ReviewResult.APPROVED
        )

    def status(self, ticket) -> str:
        ticket.refresh_from_db()
        return ticket.status

    def test_should_keep_an_approved_ticket_in_review_while_ci_runs_and_move_it_once_ci_passes(self) -> None:
        ticket, pr = self.reviewed(ci='running')
        self.approve(pr)

        self.router.after_review(ticket, approved=True)
        self.assertEqual(self.status(ticket), TaskStatus.REVIEW)

        PullRequest.objects.filter(pk=pr.pk).update(checks=[{'name': 'tests', 'result': 'passed'}])
        self.router.after_ci(PullRequest.objects.get(pk=pr.pk))
        self.assertEqual(self.status(ticket), TaskStatus.DEPLOY)

    def test_should_send_a_reviewed_ticket_with_nothing_to_test_on_to_deploy(self) -> None:
        ticket, pr = self.reviewed(ci='passed')
        self.approve(pr)

        self.router.after_review(ticket, approved=True)

        self.assertEqual(self.status(ticket), TaskStatus.DEPLOY)

    def test_should_send_an_agent_ticket_to_test_until_its_test_cases_pass_even_with_qa_switched_off(self) -> None:
        # On Flow every ticket is tested by a person in Test; the sprint QA switch does not apply.
        self.project.qa_enabled = False
        self.project.save(update_fields=['qa_enabled'])
        ticket, pr = self.reviewed(ci='passed')
        Task.objects.filter(pk=ticket.pk).update(assignee_agent_slug='tunde')
        ticket.refresh_from_db()
        self.approve(pr)

        self.router.after_review(ticket, approved=True)
        self.assertEqual(self.status(ticket), TaskStatus.TEST)

        service = QaChecklistService()
        case = service.add(ticket, title='Saves the invoice')
        service.mark(case, result=QaCaseResult.PASSED, user=self.owner)
        self.assertEqual(self.status(ticket), TaskStatus.DEPLOY)

    def test_should_keep_it_in_review_while_deploy_is_full(self) -> None:
        # Two people: Deploy holds four, all the other person's.
        self.fill(TaskStatus.DEPLOY, 4, owner=self.people(2)[1])
        ticket, pr = self.reviewed(ci='passed')
        self.approve(pr)

        self.router.after_review(ticket, approved=True)

        self.assertEqual(self.status(ticket), TaskStatus.REVIEW)

    def test_should_send_work_waiting_in_deploy_back_to_build(self) -> None:
        ticket = self.ticket(TaskStatus.DEPLOY)

        self.router.back_to_work(ticket)

        self.assertEqual(self.status(ticket), TaskStatus.BUILD)

    def test_should_keep_a_ticket_in_review_when_ci_passes_on_commits_pushed_after_the_approval(self) -> None:
        ticket, pr = self.reviewed(ci='passed')
        self.approve(pr)
        PullRequest.objects.filter(pk=pr.pk).update(head_sha='b' * 40)

        with mock.patch.object(ReviewPlan, 'allows', return_value=True):
            self.router.after_review(ticket, approved=True)
            self.router.after_ci(PullRequest.objects.get(pk=pr.pk))

        self.assertEqual(self.status(ticket), TaskStatus.REVIEW)

    def racing(self, change):
        """The router's pick of the tickets in review, with `change` happening the moment after it."""
        picked = PullRequestTickets.of

        def pick(*args, **kwargs):
            tickets = list(picked(*args, **kwargs))
            change()
            return tickets

        return mock.patch.object(PullRequestTickets, 'of', side_effect=pick)

    def test_should_not_move_a_ticket_cancelled_after_the_check_picked_it(self) -> None:
        ticket, pr = self.reviewed(ci='passed')
        self.approve(pr)

        with self.racing(lambda: Task.objects.filter(pk=ticket.pk).update(status=TaskStatus.CANCELLED)):
            self.router.after_ci(PullRequest.objects.get(pk=pr.pk))

        self.assertEqual(self.status(ticket), TaskStatus.CANCELLED)

    def test_should_not_move_a_ticket_on_a_push_that_came_after_the_check_picked_it(self) -> None:
        ticket, pr = self.reviewed(ci='passed')
        self.approve(pr)

        with (
            mock.patch.object(ReviewPlan, 'allows', return_value=True),
            self.racing(lambda: PullRequest.objects.filter(pk=pr.pk).update(head_sha='b' * 40)),
        ):
            self.router.after_review(ticket, approved=True)

        self.assertEqual(self.status(ticket), TaskStatus.REVIEW)

    def test_should_read_the_pull_request_the_ticket_is_linked_to_when_it_moves(self) -> None:
        first, second = self.linked_by_hand(1), self.linked_by_hand(2)
        ticket = self.ticket(TaskStatus.REVIEW, github_pr_number=first.pr_number)
        self.approve(first)

        with mock.patch.object(ReviewPlan, 'allows', return_value=True):
            with self.racing(lambda: Task.objects.filter(pk=ticket.pk).update(github_pr_number=second.pr_number)):
                self.router.after_ci(PullRequest.objects.get(pk=first.pk))
            self.assertEqual(self.status(ticket), TaskStatus.REVIEW)

            self.approve(second)
            self.router.after_ci(PullRequest.objects.get(pk=second.pk))
        self.assertEqual(self.status(ticket), TaskStatus.DEPLOY)

    def linked_by_hand(self, number: int):
        """A pull request with passing CI that no ticket's branch names: a ticket reaches it by its number alone."""
        return PullRequest.objects.create(
            project=self.project,
            pr_number=number,
            repo_full_name='acme/atlas',
            head_branch=f'feat/other-{number}',
            status=PullRequestStatus.OPEN,
            checks=[{'name': 'tests', 'result': 'passed', 'url': '', 'started_at': None, 'completed_at': None}],
        )

    def test_should_keep_design_feedback_and_send_the_ticket_back_while_its_owner_has_two_in_deploy(self) -> None:
        sent_back, _ = self.fill(TaskStatus.DEPLOY, 2)

        DesignReviewService().review(
            sent_back,
            result=DesignReviewResult.CHANGES_REQUESTED,
            note='The button is cut off.',
            user=self.owner,
        )

        sent_back.refresh_from_db()
        self.assertEqual((sent_back.status, sent_back.design_reviews.count()), (TaskStatus.BUILD, 1))

    def test_should_send_a_ticket_back_to_build_when_the_review_asks_for_changes(self) -> None:
        ticket, _ = self.reviewed(ci='passed')

        self.router.after_review(ticket, approved=False)

        self.assertEqual(self.status(ticket), TaskStatus.BUILD)

    def test_should_send_more_work_on_a_ticket_in_review_back_to_build(self) -> None:
        ticket, _ = self.reviewed(ci='passed')

        self.router.back_to_work(ticket)

        self.assertEqual(self.status(ticket), TaskStatus.BUILD)

    def test_should_take_a_ticket_in_test_back_to_review_when_it_is_pushed_to_after_the_review_passed(self) -> None:
        ticket, pr = self.reviewed(ci='passed')
        self.approve(pr)
        Task.objects.filter(pk=ticket.pk).update(status=TaskStatus.TEST)
        ticket.refresh_from_db()
        PullRequest.objects.filter(pk=pr.pk).update(head_sha='b' * 40)

        with mock.patch.object(ReviewPlan, 'allows', return_value=True):
            self.router.after_push(ticket, PullRequest.objects.get(pk=pr.pk))

        self.assertEqual(self.status(ticket), TaskStatus.REVIEW)

    def test_should_leave_a_ticket_in_test_on_a_push_the_review_already_read(self) -> None:
        ticket, pr = self.reviewed(ci='passed')
        self.approve(pr)
        Task.objects.filter(pk=ticket.pk).update(status=TaskStatus.TEST)
        ticket.refresh_from_db()

        with mock.patch.object(ReviewPlan, 'allows', return_value=True):
            self.router.after_push(ticket, PullRequest.objects.get(pk=pr.pk))

        self.assertEqual(self.status(ticket), TaskStatus.TEST)

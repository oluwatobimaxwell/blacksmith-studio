"""On Flow, a chat's pull request merges from the app only once every ticket it carries is in Deploy and may close:
the merge button, the API and the teammate's tool all go through `PullRequestMerge`."""

from __future__ import annotations

from unittest import mock

from apps.github.models import PullRequest
from apps.github.models.pull_request import PullRequestStatus
from apps.github.services.pull_request_merge import MergeRefused, PullRequestMerge
from apps.sprints.models import ProjectSession, SessionTicket, TaskStatus
from apps.sprints.utils.enums import ProjectSessionKind
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.services import TaskMutationError

PR_SERVICE = 'apps.github.services.task_pr_service.TaskPrService.merge_pr'
REFRESH = 'apps.github.services.pull_request_checks.PullRequestChecks.refresh'


@mock.patch(REFRESH)
class FlowSessionMergeTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)
        self.session = ProjectSession.objects.create(
            project=self.project,
            user=self.owner,
            kind=ProjectSessionKind.CODE,
            branch='chat/tidy',
            github_pr_number=12,
        )
        PullRequest.objects.create(
            project=self.project,
            session=self.session,
            pr_number=12,
            repo_full_name='acme/atlas',
            head_branch='chat/tidy',
            status=PullRequestStatus.OPEN,
            mergeable_state='clean',
            head_sha='a' * 40,
            checks=[{'name': 'tests', 'result': 'passed'}],
        )

    def carry(self, status: str, **fields):
        ticket = self.ticket(
            status, github_pr_number=fields.pop('github_pr_number', 12), github_branch='chat/tidy', **fields
        )
        SessionTicket.objects.create(session=self.session, task=ticket, added_by=self.owner)
        return ticket

    def statuses(self, *tickets) -> list[str]:
        return [type(t).objects.get(pk=t.pk).status for t in tickets]

    def test_should_not_merge_while_a_ticket_it_carries_is_still_in_test(self, _refresh) -> None:
        deploy, test = self.carry(TaskStatus.DEPLOY), self.carry(TaskStatus.TEST)

        with (
            mock.patch(PR_SERVICE) as merge,
            self.assertRaisesMessage(MergeRefused, f'{test.code}: This ticket is in Test'),
        ):
            PullRequestMerge().merge(actor=self.owner, subject=self.session)

        merge.assert_not_called()
        self.assertEqual(self.statuses(deploy, test), [TaskStatus.DEPLOY, TaskStatus.TEST])

    def test_should_not_merge_when_a_ticket_in_deploy_may_not_close(self, _refresh) -> None:
        deploy = self.carry(TaskStatus.DEPLOY)

        with (
            mock.patch(PR_SERVICE) as merge,
            mock.patch(
                'apps.github.services.code_review.DoneGate.check',
                side_effect=TaskMutationError('Not accepted yet.'),
            ),
            self.assertRaisesMessage(MergeRefused, 'Not accepted yet.'),
        ):
            PullRequestMerge().merge(actor=self.owner, subject=self.session)

        merge.assert_not_called()
        self.assertEqual(self.statuses(deploy), [TaskStatus.DEPLOY])

    def test_should_close_the_tickets_it_carries_as_it_merges(self, _refresh) -> None:
        deploy = self.carry(TaskStatus.DEPLOY)

        with mock.patch(PR_SERVICE) as merge, mock.patch('apps.github.services.code_review.DoneGate.check'):
            PullRequestMerge().merge(actor=self.owner, subject=self.session)

        merge.assert_called_once()
        self.assertEqual(self.statuses(deploy), [TaskStatus.DONE])

    def test_should_leave_out_a_ticket_with_a_pull_request_of_its_own(self, _refresh) -> None:
        deploy, own = self.carry(TaskStatus.DEPLOY), self.carry(TaskStatus.BUILD, github_pr_number=31)

        with mock.patch(PR_SERVICE) as merge, mock.patch('apps.github.services.code_review.DoneGate.check'):
            PullRequestMerge().merge(actor=self.owner, subject=self.session)

        merge.assert_called_once()
        self.assertEqual(self.statuses(deploy, own), [TaskStatus.DONE, TaskStatus.BUILD])

"""The ticket's QA reported on its pull request as the "Blacksmith QA" check."""

from __future__ import annotations

from unittest.mock import MagicMock

from django.test import TestCase

from apps.github.models import PullRequest
from apps.github.services.qa_commit_status import QaCommitStatus
from apps.sprints.models import QaCaseResult
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.checks.qa_checklist_service import QaChecklistService
from clients.github import GithubForbiddenError


class QaCommitStatusTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        type(self.project).objects.filter(pk=self.project.pk).update(qa_enabled=True, github_installation_id=7)
        self.task.refresh_from_db()
        PullRequest.objects.create(
            project=self.project, task=self.task, pr_number=11, repo_full_name='acme/atlas', head_branch='feat/x',
            head_sha='c' * 40,
        )
        self.client = MagicMock()
        self.status = QaCommitStatus(client_factory=lambda _: self.client)

    def _reported(self) -> dict:
        args, kwargs = self.client.set_commit_status.call_args
        return {'repo': args[0], 'sha': args[1], **kwargs}

    def test_should_hold_the_merge_while_cases_are_left(self) -> None:
        QaChecklistService().add(self.task, title='Saves the draft')

        self.assertTrue(self.status.publish(self.task))

        self.assertEqual(self._reported(), {
            'repo': 'acme/atlas', 'sha': 'c' * 40, 'state': 'pending', 'context': 'Blacksmith QA',
            'description': '0 of 1 test cases passed.',
        })

    def test_should_hold_it_before_any_case_is_written(self) -> None:
        self.status.publish(self.task)

        self.assertEqual((self._reported()['state'], self._reported()['description']), ('pending', 'No test cases yet.'))

    def test_should_pass_once_every_case_has_passed(self) -> None:
        service = QaChecklistService()
        service.mark(service.add(self.task, title='Saves the draft'), result=QaCaseResult.PASSED, user=self.user)

        self.status.publish(self.task)

        self.assertEqual(self._reported()['state'], 'success')

    def test_should_report_nothing_on_a_project_without_qa(self) -> None:
        type(self.project).objects.filter(pk=self.project.pk).update(qa_enabled=False)
        self.task.refresh_from_db()

        self.assertFalse(self.status.publish(self.task))
        self.client.set_commit_status.assert_not_called()

    def test_should_carry_on_when_the_app_may_not_write_statuses(self) -> None:
        self.client.set_commit_status.side_effect = GithubForbiddenError('no', 403)

        self.assertFalse(self.status.publish(self.task))

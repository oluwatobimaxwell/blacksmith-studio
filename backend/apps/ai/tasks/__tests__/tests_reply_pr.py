"""`ai.task_pr_reply.run` — somebody said something, answer it.

Thin by design. The reading and the answering are
`services.developer`'s; what is locked down here is that a task with
no pull request goes nowhere, and that a sandbox failure is reported
rather than thrown at a webhook.
"""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.ai.tasks.reply_pr import run_task_pr_reply


class ReplyTaskTests(StandInTeam, SimpleTestCase):
    def setUp(self) -> None:
        self.task = mock.Mock(pk='t-1', github_pr_number=11)
        self.developer = mock.Mock()

        for target, double in (
            ('services.developer.ProjectSandboxDev',
             mock.Mock(return_value=self.developer)),
            ('apps.github.services.code_review.ReviewTarget.for_task',
             mock.Mock(return_value=self.task)),
        ):
            patcher = mock.patch(target, double)
            patcher.start()
            self.addCleanup(patcher.stop)

    def test_should_report_a_posted_reply(self) -> None:
        self.developer.reply.return_value = 'Because it is O(n) per row.'

        result = run_task_pr_reply(task_id='t-1')

        self.assertTrue(result['ok'])
        self.assertTrue(result['posted'])

    def test_should_treat_saying_nothing_as_success(self) -> None:
        """A thread whose last word is already ours needs no reply, and
        silence beats filling the space."""
        self.developer.reply.return_value = None

        result = run_task_pr_reply(task_id='t-1')

        self.assertTrue(result['ok'])
        self.assertFalse(result['posted'])

    def test_should_answer_in_the_reviewer_s_voice(self) -> None:
        self.developer.reply.return_value = 'ok'

        run_task_pr_reply(task_id='t-1')

        _, kwargs = self.developer.reply.call_args
        self.assertIn('Lars', kwargs['persona'])

    def test_should_report_a_sandbox_that_fell_over(self) -> None:
        self.developer.reply.side_effect = RuntimeError('no checkout')

        result = run_task_pr_reply(task_id='t-1')

        self.assertFalse(result['ok'])
        self.assertEqual(result['reason'], 'RuntimeError')


class NoTaskTests(StandInTeam, SimpleTestCase):
    def test_should_do_nothing_without_a_task(self) -> None:
        with mock.patch(
            'apps.github.services.code_review.ReviewTarget.for_task',
            return_value=None,
        ):
            result = run_task_pr_reply(task_id='gone')

        self.assertFalse(result['ok'])
        self.assertEqual(result['reason'], 'no_task_with_pull_request')

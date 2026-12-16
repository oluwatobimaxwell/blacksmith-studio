"""`CodeReviewer` — the four ways a pass ends, and what each one does.

The line these lock down is the one the whole design rests on:
`review()` only reads, `publish()` owns every write. A dry run that
records a round or mails somebody is not a dry run.
"""

from __future__ import annotations

from types import SimpleNamespace
from pathlib import Path
from unittest import mock

from django.test import SimpleTestCase

from services.developer.review.config import ReviewConfig
from services.developer.review.result import ReviewPass
from services.developer.review.reviewer import CodeReviewer
from services.developer.review.severity import Severity

MODULE = 'services.developer.review.reviewer'


def _task(pr_number: int = 11) -> SimpleNamespace:
    project = SimpleNamespace(
        id='p-1', repo_full_name='octo/repo', github_installation_id=1, mode='apprenticeship',
    )
    sprint = SimpleNamespace(
        project=project, name='Sprint 1', code='S1',
        goal='Ship pagination', brief='',
    )
    return SimpleNamespace(
        sprint=sprint, github_pr_number=pr_number, pk='t-1',
        code='ATL-7', title='Add pagination', priority='high',
        description='Paginate the task list.',
    )


def _pull_request(head_sha: str = 'b' * 40) -> mock.Mock:
    return mock.Mock(
        head_sha=head_sha, head_ref='feat/pagination', base_ref='main',
        title='Add pagination', url='https://github.com/octo/repo/pull/11',
    )


def _answer(severity: str = 'medium', line: int = 12) -> dict:
    return {
        'summary': 'One thing to fix.',
        'findings': [{
            'file': 'app/views.py',
            'line': line,
            'severity': severity,
            'summary': 'Unbounded query',
            'failure_scenario': '10k tasks load every row.',
            'things_to_learn': 'QuerySet slicing.',
        }],
    }


class ReviewerTestCase(SimpleTestCase):
    """Every collaborator is built inside the reviewer, so the seams
    are the module-level names it builds them from."""

    def setUp(self) -> None:
        self.github = mock.Mock()
        self.github.pull_request.return_value = _pull_request()
        self.github.anchors.return_value = {'app/views.py': {12}}
        self.github.post_review.return_value = 'COMMENT'
        self.github.compare.return_value = {'app/views.py': {12}}

        self.agent = mock.Mock()
        self.history = mock.Mock()
        self.history.latest.return_value = None
        self.outcome = mock.Mock()
        self.commentary = mock.Mock()
        self.commentary.already_said.return_value = False
        self.composer = mock.Mock()
        self.composer.compose.return_value = None

        patches = {
            'ClaudeCode': mock.Mock(return_value=self.agent),
            'RoundHistory': mock.Mock(return_value=self.history),
            'ReviewOutcome': mock.Mock(return_value=self.outcome),
            'TaskCommentary': mock.Mock(return_value=self.commentary),
            'PriorReviewComposer': mock.Mock(return_value=self.composer),
        }
        for name, double in patches.items():
            patcher = mock.patch(f'{MODULE}.{name}', double)
            patcher.start()
            self.addCleanup(patcher.stop)

    def _reviewer(self, **config) -> CodeReviewer:
        return CodeReviewer(
            _task(), cwd='/workspace/p-1', github=self.github,
            persona='You are Lars.', config=ReviewConfig(**config),
        )


class WatchedReadTests(ReviewerTestCase):
    """A review is minutes of reading, and a caller holding only the
    answer has a spinner to show for it."""

    def test_should_ask_for_the_read_it_can_watch(self) -> None:
        """The seam this suite has broken at twice: every collaborator
        here is a Mock, which answers any method name at all, so a
        reviewer calling one `ClaudeCode` does not have would pass
        every test above and fail on the first real review."""
        from services.developer.claude_code.client import ClaudeCode

        self.agent.watch_json.return_value = _answer()

        self._reviewer().review()

        self.assertTrue(self.agent.watch_json.called)
        self.assertTrue(hasattr(ClaudeCode, 'watch_json'))

    def test_should_hand_every_step_to_whoever_is_watching(self) -> None:
        seen: list = []
        # Bound once: `seen.append` is a fresh object on every access,
        # so comparing two lookups of it would never match.
        watcher = seen.append
        self.agent.watch_json.return_value = _answer()

        CodeReviewer(
            _task(), cwd='/workspace/p-1', github=self.github,
            persona='You are Lars.', config=ReviewConfig(),
            on_event=watcher,
        ).review()

        self.assertIs(
            self.agent.watch_json.call_args.kwargs['on_event'], watcher,
        )

    def test_should_read_unwatched_when_nobody_is_looking(self) -> None:
        """A dry run has nowhere to show steps, and must still run."""
        self.agent.watch_json.return_value = _answer()

        self._reviewer().review()

        self.assertIsNone(
            self.agent.watch_json.call_args.kwargs['on_event'],
        )


class ReviewReadsOnlyTests(ReviewerTestCase):
    def test_should_return_the_findings_it_was_given(self) -> None:
        self.agent.watch_json.return_value = _answer()

        outcome = self._reviewer().review()

        self.assertTrue(outcome.ok)
        self.assertEqual(len(outcome.findings.findings), 1)
        self.assertEqual(outcome.head_sha, 'b' * 40)
        self.assertEqual(outcome.head_branch, 'feat/pagination')

    def test_should_write_nothing_while_reading(self) -> None:
        """The whole reason `review` and `publish` are separate."""
        self.agent.watch_json.return_value = _answer()

        self._reviewer().review()

        self.outcome.reviewed.assert_not_called()
        self.outcome.unread.assert_not_called()
        self.github.post_review.assert_not_called()

    def test_should_report_a_pull_request_it_cannot_read(self) -> None:
        self.github.pull_request.side_effect = RuntimeError('404')

        outcome = self._reviewer().review()

        self.assertFalse(outcome.ok)
        self.assertEqual(outcome.reason, ReviewPass.UNAVAILABLE)

    def test_should_report_an_agent_that_gave_us_nothing(self) -> None:
        self.agent.watch_json.return_value = None

        outcome = self._reviewer().review()

        self.assertEqual(outcome.reason, ReviewPass.UNREAD)
        self.assertEqual(outcome.head_sha, 'b' * 40)

    def test_should_report_findings_it_cannot_validate(self) -> None:
        self.agent.watch_json.return_value = {'summary': 'x', 'findings': [
            {'file': 'a.py', 'line': 1, 'severity': 'spicy',
             'summary': 's', 'failure_scenario': 'f'},
        ]}

        self.assertEqual(
            self._reviewer().review().reason, ReviewPass.UNREAD,
        )

    def test_should_drop_findings_below_the_bar(self) -> None:
        self.agent.watch_json.return_value = _answer(severity='low')

        outcome = self._reviewer(min_severity=Severity.HIGH).review()

        self.assertTrue(outcome.ok)
        self.assertEqual(outcome.findings.findings, [])

    def test_should_hand_the_agent_what_was_said_last_round(self) -> None:
        self.history.latest.return_value = mock.Mock(commit_sha='a' * 40)
        self.composer.compose.return_value = mock.Mock(
            findings=(),
            render=mock.Mock(return_value='## What you said last time'),
        )
        self.agent.watch_json.return_value = _answer()

        self._reviewer().review()

        _, kwargs = self.agent.watch_json.call_args
        self.assertIn('What you said last time', kwargs['prompt'])


class AffordabilityTests(ReviewerTestCase):
    def _broke(self):
        spend = mock.Mock()
        spend.afford.return_value = False
        spend.kwargs = {'usage_scope': None, 'usage_kind': ''}
        return spend

    def test_should_not_read_a_change_nobody_can_pay_for(self) -> None:
        """A review is minutes of agent time. Finding out afterwards
        means having spent it anyway."""
        reviewer = CodeReviewer(
            _task(), cwd='/workspace/p-1', github=self.github,
            spend=self._broke(),
        )

        outcome = reviewer.review()

        self.assertEqual(outcome.reason, ReviewPass.UNAFFORDABLE)
        self.agent.watch_json.assert_not_called()

    def test_should_not_blame_the_reviewer_for_an_unpaid_invoice(
        self,
    ) -> None:
        """No round: nothing read the change, and `incomplete` would
        read as the reviewer having failed."""
        reviewer = CodeReviewer(
            _task(), cwd='/workspace/p-1', github=self.github,
            spend=self._broke(),
        )

        reviewer.publish(reviewer.review())

        self.outcome.unread.assert_not_called()
        self.outcome.reviewed.assert_not_called()


class BusyCheckoutTests(ReviewerTestCase):
    def test_should_not_record_a_round_for_a_busy_checkout(self) -> None:
        """A checkout in use is not the reviewer failing. Recording
        `incomplete` would say it read the change and could not
        finish, which the done gate then acts on."""
        reviewer = self._reviewer()

        reviewer.publish(ReviewPass(reason=ReviewPass.BUSY))

        self.outcome.unread.assert_not_called()
        self.outcome.reviewed.assert_not_called()

    def test_should_still_record_a_pass_that_actually_failed(
        self,
    ) -> None:
        """The distinction the done gate depends on."""
        reviewer = self._reviewer()

        reviewer.publish(ReviewPass(
            reason=ReviewPass.UNREAD, head_sha='b' * 40,
        ))

        self.outcome.unread.assert_called_once()


class StandstillTests(ReviewerTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.history.latest.return_value = mock.Mock(
            commit_sha='b' * 40, result='changes_requested',
            findings_total=1, summary_text='Looked at it.',
        )

    def test_should_not_re_read_a_branch_that_has_not_moved(self) -> None:
        with mock.patch(f'{MODULE}.StandstillNote') as note:
            note.return_value.compose.return_value = 'Nothing has changed.'
            outcome = self._reviewer().review()

        self.assertTrue(outcome.stood_still)
        self.assertEqual(outcome.note, 'Nothing has changed.')
        self.agent.watch_json.assert_not_called()

    def test_should_say_so_instead_of_posting_a_review(self) -> None:
        with mock.patch(f'{MODULE}.StandstillNote') as note:
            note.return_value.compose.return_value = 'Nothing has changed.'
            reviewer = self._reviewer()
            reviewer.publish(reviewer.review())

        self.outcome.standstill.assert_called_once()
        self.github.post_review.assert_not_called()

    def test_should_not_pay_for_a_note_it_has_already_left(self) -> None:
        """Pressing the button a third time on an unmoved branch is
        the habit being corrected — it must not be the most expensive
        thing the reviewer does."""
        self.commentary.already_said.return_value = True

        with mock.patch(f'{MODULE}.StandstillNote') as note:
            reviewer = self._reviewer()
            outcome = reviewer.review()
            reviewer.publish(outcome)

        note.return_value.compose.assert_not_called()
        self.assertEqual(outcome.note, '')
        self.outcome.standstill.assert_not_called()


class PublishTests(ReviewerTestCase):
    def _published(self, **config):
        self.agent.watch_json.return_value = _answer()
        reviewer = self._reviewer(**config)
        return reviewer, reviewer.publish(reviewer.review())

    def test_should_post_and_then_tell_everyone(self) -> None:
        _, review = self._published()

        self.assertIsNotNone(review)
        self.github.post_review.assert_called_once()
        self.outcome.reviewed.assert_called_once()

    def test_should_anchor_the_review_to_the_head_it_read(self) -> None:
        self._published()

        _, kwargs = self.github.post_review.call_args
        self.assertEqual(kwargs['commit_id'], 'b' * 40)

    def test_should_record_an_unread_round_when_the_post_fails(
        self,
    ) -> None:
        """The read happened and the post did not, which is not the
        same as never having looked — and the gate has to know."""
        self.github.post_review.side_effect = RuntimeError('422')

        _, review = self._published()

        self.assertIsNone(review)
        self.outcome.unread.assert_called_once()
        self.outcome.reviewed.assert_not_called()

    def test_should_record_an_unread_round_for_a_pass_that_failed(
        self,
    ) -> None:
        self.agent.watch_json.return_value = None
        reviewer = self._reviewer()

        reviewer.publish(reviewer.review())

        self.outcome.unread.assert_called_once()
        _, kwargs = self.outcome.unread.call_args
        self.assertEqual(kwargs['head_sha'], 'b' * 40)

    def test_should_approve_a_clean_read(self) -> None:
        self.agent.watch_json.return_value = {'summary': 'Fine.', 'findings': []}
        reviewer = self._reviewer()

        reviewer.publish(reviewer.review())

        _, kwargs = self.github.post_review.call_args
        self.assertEqual(kwargs['event'], 'APPROVE')
        _, delivered = self.outcome.reviewed.call_args
        self.assertEqual(delivered['summary'].verdict, 'approved')


class FoundTests(ReviewerTestCase):
    """A review a session already wrote, made into the pass `review()` would give."""

    def test_should_carry_the_findings_at_the_pull_requests_head(self) -> None:
        from services.developer.review.findings import FindingsResponse

        findings = FindingsResponse.model_validate({'summary': 'Changes needed.', 'findings': [_answer()['findings'][0]]})

        outcome = self._reviewer().found(findings)

        self.assertTrue(outcome.ok)
        self.assertEqual((outcome.findings, outcome.head_sha), (findings, 'b' * 40))

    def test_should_say_the_pull_request_could_not_be_read(self) -> None:
        from services.developer.review.findings import FindingsResponse

        self.github.pull_request.side_effect = RuntimeError('gone')

        outcome = self._reviewer().found(FindingsResponse(summary='x', findings=[]))

        self.assertEqual(outcome.reason, ReviewPass.UNAVAILABLE)


class ReviewedTreeTests(SimpleTestCase):
    """Which tree the review reads.

    The project's checkout sits on the base branch, so a review run
    against it answers about the code as it was before the change —
    confidently, and in the same shape as a review that worked. That is
    the failure worth a test: nothing about it looks wrong.
    """

    def _reviewer(self, worktrees) -> CodeReviewer:
        from services.developer.review.ground import WorktreeGround

        return CodeReviewer(
            _task(), cwd='/workspace/p-1', github=mock.Mock(),
            config=ReviewConfig(bot_login='lars'),
            ground=WorktreeGround(
                Path('/workspace/p-1'), worktrees=worktrees,
            ),
        )

    @staticmethod
    def _worktrees(tree) -> mock.Mock:
        worktrees = mock.Mock()
        worktrees.at.return_value.__enter__ = mock.Mock(return_value=tree)
        worktrees.at.return_value.__exit__ = mock.Mock(return_value=False)
        return worktrees

    def _ask(self, tree):
        worktrees = self._worktrees(tree)
        reviewer = self._reviewer(worktrees)
        with mock.patch.object(
            reviewer._ground._agent, 'watch_json',
        ) as ask:
            ask.return_value = None
            reviewer._ask(_pull_request(), None)
        return worktrees, ask.call_args.kwargs

    def test_should_read_the_branch_when_it_has_a_tree(self) -> None:
        worktrees, sent = self._ask('/workspace/.worktrees/p-1')

        worktrees.at.assert_called_once_with('origin/feat/pagination')
        self.assertEqual(sent['cwd'], '/workspace/.worktrees/p-1')

    def test_should_say_the_tree_is_the_branch(self) -> None:
        """So the agent reaches for Read and Grep, which now mean what
        they say, instead of spending a step per file on `git show`."""
        _, sent = self._ask('/workspace/.worktrees/p-1')

        self.assertIn('checked out at `origin/feat/pagination`',
                      sent['prompt'])

    def test_should_fall_back_to_the_base_checkout(self) -> None:
        """A review from the base is worth more than no review — but
        only if the agent is told, which the next test covers."""
        _, sent = self._ask(None)

        self.assertEqual(sent['cwd'], Path('/workspace/p-1'))

    def test_should_warn_the_agent_when_it_is_reading_the_base(
        self,
    ) -> None:
        _, sent = self._ask(None)

        self.assertIn('checked out at the base', sent['prompt'])
        self.assertIn('git show origin/feat/pagination:<path>',
                      sent['prompt'])

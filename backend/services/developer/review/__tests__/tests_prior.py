"""`prior/` — not saying the same thing twice.

The three rules a second pass has to follow: do not re-read a branch
that has not moved, do not refile a finding about code this push did
not touch, and do not forget what was said last round.
"""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from services.developer.review.prior.composer import PriorReviewComposer
from services.developer.review.prior.fetcher import PriorReviewFetcher
from services.developer.review.prior.incremental import IncrementalFilter
from services.developer.review.prior.note import FALLBACK, StandstillNote
from services.developer.review.prior.prior import (
    PriorFinding, PriorReplyLine, PriorReview,
)
from services.developer.review.prior.standstill import Standstill

from services.developer.review.__tests__ import finding


def _round(**kwargs):
    return mock.Mock(**{
        'commit_sha': 'a' * 40,
        'summary_text': 'Looked at it.',
        'findings': [],
        'result': 'changes_requested',
        'findings_total': 1,
        **kwargs,
    })


class StandstillTests(SimpleTestCase):
    def test_should_see_a_branch_that_has_not_moved(self) -> None:
        self.assertTrue(Standstill.reached(_round(), 'a' * 40))

    def test_should_see_a_branch_that_has(self) -> None:
        self.assertFalse(Standstill.reached(_round(), 'b' * 40))

    def test_should_not_call_a_first_pass_a_standstill(self) -> None:
        """No prior round means nobody has read it, not that nothing
        changed."""
        self.assertFalse(Standstill.reached(None, 'a' * 40))

    def test_should_not_trip_on_an_unknown_head(self) -> None:
        self.assertFalse(Standstill.reached(_round(), ''))

    def test_should_re_read_after_a_pass_that_never_finished(self) -> None:
        """The deadlock this exists to prevent: a failed review records
        a round at the current head, and comparing shas alone then
        refuses every retry. The apprentice has nothing to push, so the
        pull request is never reviewed at all."""
        self.assertFalse(
            Standstill.reached(_round(result='incomplete'), 'a' * 40),
        )

    def test_should_re_read_while_a_round_is_still_in_flight(self) -> None:
        self.assertFalse(
            Standstill.reached(_round(result='pending'), 'a' * 40),
        )

    def test_should_hold_after_a_review_that_landed(self) -> None:
        for result in ('approved', 'changes_requested'):
            self.assertTrue(
                Standstill.reached(_round(result=result), 'a' * 40),
                result,
            )


class IncrementalFilterTests(SimpleTestCase):
    def test_should_keep_a_finding_on_a_line_this_push_moved(self) -> None:
        kept = IncrementalFilter.settled_removed(
            [finding(line=12)], {'app/views.py': {12, 13}},
        )
        self.assertEqual(len(kept), 1)

    def test_should_drop_a_finding_on_settled_code(self) -> None:
        """Code reviewed once and let through does not get reopened
        because a second read had a new opinion about it."""
        kept = IncrementalFilter.settled_removed(
            [finding(line=99)], {'app/views.py': {12}},
        )
        self.assertEqual(kept, [])

    def test_should_drop_a_finding_in_a_file_this_push_left_alone(
        self,
    ) -> None:
        kept = IncrementalFilter.settled_removed(
            [finding(file='other.py')], {'app/views.py': {12}},
        )
        self.assertEqual(kept, [])

    def test_should_keep_everything_on_a_first_pass(self) -> None:
        github = mock.Mock()
        kept = IncrementalFilter(github).apply(
            [finding()], prior_sha='', head_sha='b' * 40,
        )
        self.assertEqual(len(kept), 1)
        github.compare.assert_not_called()

    def test_should_keep_everything_when_the_compare_fails(self) -> None:
        """A force-push loses the sha to compare against. Losing a real
        concern to that is expensive; one stale nit is not."""
        github = mock.Mock()
        github.compare.side_effect = RuntimeError('gone')

        kept = IncrementalFilter(github).apply(
            [finding()], prior_sha='a' * 40, head_sha='b' * 40,
        )

        self.assertEqual(len(kept), 1)


class PriorReviewTests(SimpleTestCase):
    def test_should_be_empty_when_nothing_was_said(self) -> None:
        self.assertTrue(PriorReview().is_empty)

    def test_should_render_a_finding_with_the_reply_under_it(self) -> None:
        """The reply is the whole point — without it the next pass
        cannot tell a concession from a repeat."""
        block = PriorReview(findings=(
            PriorFinding(
                path='app/views.py', line=12, body='Unbounded query',
                commit_sha='abcdef1234',
                replies=(PriorReplyLine('apprentice', 'Paginated now.'),),
            ),
        )).render()

        self.assertIn('app/views.py:12', block)
        self.assertIn('[you] Unbounded query', block)
        self.assertIn('[apprentice] Paginated now.', block)
        self.assertIn('abcdef1', block)

    def test_should_mark_summary_only_findings_as_unanswerable(
        self,
    ) -> None:
        block = PriorReview(summary_only_findings=(
            PriorFinding(
                path='bin/blob', line=None, body='Cannot read this',
                commit_sha='',
            ),
        )).render()

        self.assertIn('nobody could reply to these', block)
        self.assertIn('bin/blob', block)


class PriorReviewFetcherTests(SimpleTestCase):
    BOT = 'lars[bot]'

    def _fetcher(self, comments):
        github = mock.Mock()
        github.review_comments.return_value = comments
        return PriorReviewFetcher(github, bot_login=self.BOT)

    def test_should_return_nothing_on_a_first_pass(self) -> None:
        self.assertIsNone(self._fetcher([]).fetch(7))

    def test_should_ignore_comments_that_are_not_ours(self) -> None:
        prior = self._fetcher([
            {'id': 1, 'user_login': 'someone', 'body': 'drive-by'},
        ]).fetch(7)
        self.assertIsNone(prior)

    def test_should_group_a_reply_under_ourfinding(self) -> None:
        prior = self._fetcher([
            {'id': 1, 'user_login': self.BOT, 'body': 'Unbounded query',
             'path': 'app/views.py', 'line': 12, 'commit_id': 'abc'},
            {'id': 2, 'user_login': 'apprentice', 'body': 'Fixed.',
             'in_reply_to_id': 1, 'created_at': '2026-01-01'},
        ]).fetch(7)

        self.assertEqual(len(prior.findings), 1)
        self.assertEqual(prior.findings[0].replies[0].body, 'Fixed.')

    def test_should_follow_a_reply_anchored_to_another_reply(self) -> None:
        """GitHub sometimes hangs a reply off a sibling rather than off
        the finding, and taking the parent at face value strands half
        the conversation."""
        prior = self._fetcher([
            {'id': 1, 'user_login': self.BOT, 'body': 'Unbounded query',
             'path': 'app/views.py', 'line': 12, 'commit_id': 'abc'},
            {'id': 2, 'user_login': 'apprentice', 'body': 'Why?',
             'in_reply_to_id': 1, 'created_at': '2026-01-01'},
            {'id': 3, 'user_login': 'apprentice', 'body': 'Never mind.',
             'in_reply_to_id': 2, 'created_at': '2026-01-02'},
        ]).fetch(7)

        bodies = [r.body for r in prior.findings[0].replies]
        self.assertEqual(bodies, ['Why?', 'Never mind.'])

    def test_should_survive_github_being_unreadable(self) -> None:
        github = mock.Mock()
        github.review_comments.side_effect = RuntimeError('502')
        fetcher = PriorReviewFetcher(github, bot_login=self.BOT)

        self.assertIsNone(fetcher.fetch(7))


class PriorReviewComposerTests(SimpleTestCase):
    def test_should_carry_forward_a_finding_that_never_got_a_line(
        self,
    ) -> None:
        """A summary-only finding is invisible to GitHub's inline
        endpoint, so without the round it reads as never said and comes
        back next pass."""
        composed = PriorReviewComposer.summary_only(
            _round(findings=[{'file': 'bin/blob', 'line': None,
                              'summary': 'Cannot read this'}]),
            inline=(),
        )
        self.assertEqual(len(composed), 1)
        self.assertEqual(composed[0].body, 'Cannot read this')

    def test_should_not_repeat_a_finding_that_did_get_a_line(self) -> None:
        composed = PriorReviewComposer.summary_only(
            _round(findings=[{'file': 'app/views.py', 'line': 12,
                              'summary': 'Unbounded query'}]),
            inline=(PriorFinding('app/views.py', 12, 'Unbounded query', 'a'),),
        )
        self.assertEqual(composed, ())

    def test_should_survive_a_line_it_cannot_read(self) -> None:
        composed = PriorReviewComposer.summary_only(
            _round(findings=[{'file': 'x.py', 'line': 'twelve'}]),
            inline=(),
        )
        self.assertIsNone(composed[0].line)


class StandstillNoteTests(SimpleTestCase):
    def _note(self, agent):
        return StandstillNote(agent, cwd='/workspace/x', persona='I am Lars.')

    def test_should_use_what_the_agent_wrote(self) -> None:
        agent = mock.Mock()
        agent.ask_json.return_value = {'message': 'Nothing has changed.'}

        note = self._note(agent).compose(
            pr_title='Add pagination', head_sha='a' * 40,
            prior_round=_round(),
        )

        self.assertEqual(note, 'Nothing has changed.')

    def test_should_fall_back_when_the_agent_will_not_answer(self) -> None:
        """A reviewer that goes quiet because a model is down
        reproduces the exact silence this exists to fix."""
        agent = mock.Mock()
        agent.ask_json.side_effect = RuntimeError('down')

        self.assertEqual(
            self._note(agent).compose(
                pr_title='x', head_sha='a' * 40, prior_round=_round(),
            ),
            FALLBACK,
        )

    def test_should_fall_back_on_an_empty_answer(self) -> None:
        agent = mock.Mock()
        agent.ask_json.return_value = {'message': '   '}

        self.assertEqual(
            self._note(agent).compose(
                pr_title='x', head_sha='a' * 40, prior_round=_round(),
            ),
            FALLBACK,
        )

    def test_should_tell_the_agent_not_to_read_the_code_again(self) -> None:
        prompt = StandstillNote.prompt(
            persona='', pr_title='Add pagination',
            head_sha='abcdef1234', prior_round=_round(),
        )
        self.assertIn('Do not read the code', prompt)
        self.assertIn('abcdef1', prompt)
        self.assertIn('Looked at it.', prompt)

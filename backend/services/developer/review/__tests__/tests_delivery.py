"""`delivery/` — the review reaching a person.

The review is one artifact on GitHub. Everything here is a different
surface the same fact has to appear on, because the apprentice who
pushed and closed the tab is watching none of them.
"""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase, TestCase

from services.developer.review.delivery.commentary import TaskCommentary
from services.developer.review.delivery.outcome import ReviewOutcome
from services.developer.review.delivery.presence import ReviewPresence
from services.developer.progress import ReviewProgress
from services.developer.review.delivery.summary import ReviewSummary
from services.developer.review.findings import Finding, FindingsResponse
from services.developer.review.publisher import Publisher
from services.developer.review.verdict import Verdict

from services.developer.review.__tests__ import finding


def _summary(**over) -> ReviewSummary:
    fields = {
        'pr_number': 11,
        'pr_url': 'https://github.com/octo/repo/pull/11',
        'summary': 'One thing to fix.',
        'findings_total': 1,
        'inline_count': 1,
        'summary_count': 0,
        'requested_changes': False,
        'verdict': 'changes_requested',
        'head_sha': 'a' * 40,
    }
    fields.update(over)
    return ReviewSummary(**fields)


class VerdictTests(SimpleTestCase):
    def test_should_ask_for_changes_when_anything_was_found(self) -> None:
        self.assertEqual(Verdict.of([finding()]), 'changes_requested')

    def test_should_approve_a_clean_read(self) -> None:
        self.assertEqual(Verdict.of([]), 'approved')

    def test_should_not_call_a_failed_pass_clean(self) -> None:
        """The failure mode worth ruling out: a review that never ran
        looking like an approval, and the done gate letting the task
        close on it."""
        self.assertEqual(Verdict.UNREAD, 'incomplete')
        self.assertNotEqual(Verdict.UNREAD, Verdict.of([]))


class ReviewSummaryTests(SimpleTestCase):
    def test_should_report_changes_from_our_verdict_not_githubs(
        self,
    ) -> None:
        """GitHub downgrades a verdict on a PR the App opened. The
        apprentice was still asked for changes."""
        findings = FindingsResponse(
            summary='Blocker.', findings=[finding(severity='critical')],
        )
        review = Publisher(findings, {'app/views.py': {12}}).build()

        summary = ReviewSummary.of(
            findings=findings, review=review,
            verdict=Verdict.of(findings.findings),
            pr_number=11, pr_url='u', head_sha='a' * 40,
        )

        self.assertTrue(summary.requested_changes)
        self.assertEqual(summary.verdict, 'changes_requested')

    def test_should_count_what_could_not_be_anchored(self) -> None:
        findings = FindingsResponse(
            summary='', findings=[finding(line=999)],
        )
        review = Publisher(findings, {'app/views.py': {12}}).build()

        summary = ReviewSummary.of(
            findings=findings, review=review, verdict='changes_requested',
            pr_number=11, pr_url='u', head_sha='a' * 40,
        )

        self.assertEqual(summary.inline_count, 0)
        self.assertEqual(summary.summary_count, 1)


class ReviewPresenceTests(SimpleTestCase):
    def _claiming(self, claimed):
        client = mock.Mock()
        client.pipeline.return_value.execute.return_value = [claimed, True]
        return client

    def test_should_read_the_snapshot_as_numbers_and_states(self) -> None:
        read = ReviewPresence.states({
            '8': '{"state": "reviewing", "since": 120.0}',
            '3': '{"state": "queued", "since": 60.0}',
        })

        self.assertEqual(
            {pr: entry.state for pr, entry in read.items()},
            {3: 'queued', 8: 'reviewing'},
        )
        self.assertEqual(read[8].since, 120.0)

    def test_should_read_an_entry_written_before_the_clock(self) -> None:
        """A bare string is what the hash held before the value
        carried a `since`. A deploy landing mid-review must not leave
        a banner nothing can take down."""
        read = ReviewPresence.states({'8': 'reviewing'})

        self.assertEqual(read[8].state, 'reviewing')
        self.assertEqual(read[8].since, 0.0)

    def test_should_read_an_unknown_state_as_queued(self) -> None:
        """The entry is kept — something has to be able to clear it —
        but a stray value must not reach a reader as though it meant
        something."""
        read = ReviewPresence.states({'8': 'sideways'})

        self.assertEqual(read[8].state, ReviewPresence.QUEUED)

    def test_should_order_the_snapshot(self) -> None:
        """So the banner renders the same way twice."""
        self.assertEqual(
            list(ReviewPresence.states({'17': 'queued', '3': 'queued'})),
            [3, 17],
        )

    def test_should_not_let_one_bad_entry_poison_the_snapshot(
        self,
    ) -> None:
        read = ReviewPresence.states({'8': 'reviewing', 'junk': 'queued'})

        self.assertEqual(list(read), [8])

    def test_should_hide_the_banner_when_redis_is_unreachable(self) -> None:
        """Showing nothing is the safe failure. It must never be what
        stops a review."""
        client = mock.Mock()
        client.hgetall.side_effect = OSError('no route')

        self.assertEqual(
            ReviewPresence(client=client).for_project('p'), {},
        )

    def test_should_claim_a_pull_request_nobody_holds(self) -> None:
        self.assertTrue(
            ReviewPresence(client=self._claiming(1)).claim('p', 11),
        )

    def test_should_report_a_pull_request_already_claimed(self) -> None:
        """A board transition and a "re-request review" click landing
        together is the ordinary way two passes start on one PR."""
        self.assertFalse(
            ReviewPresence(client=self._claiming(0)).claim('p', 11),
        )

    def test_should_claim_as_queued_by_default(self) -> None:
        """At claim time that is all that is true — the checkout may
        be busy."""
        client = self._claiming(1)

        ReviewPresence(client=client).claim('p', 11)

        (_, _, value), _ = client.pipeline.return_value.hsetnx.call_args
        self.assertEqual(
            ReviewPresence.states({'11': value})[11].state,
            ReviewPresence.QUEUED,
        )

    def test_should_survive_a_write_it_cannot_make(self) -> None:
        client = mock.Mock()
        client.pipeline.side_effect = OSError('no route')

        # True: the guard is a courtesy, the checkout lock is the real
        # defence, and a blinking store must not stop reviews.
        self.assertTrue(ReviewPresence(client=client).claim('p', 11))

    def test_should_promote_a_claim_it_already_holds(self) -> None:
        client = mock.Mock()

        ReviewPresence(client=client).mark(
            'p', 11, ReviewPresence.REVIEWING,
        )

        client.hset.assert_called_once()

    def test_should_restart_the_clock_on_promotion(self) -> None:
        """"Reading for 20 seconds" is the useful number, not
        "claimed 9 minutes ago" when the 9 were spent waiting."""
        client = mock.Mock()

        ReviewPresence(client=client).mark(
            'p', 11, ReviewPresence.REVIEWING,
        )

        (_, _, value), _ = client.hset.call_args
        self.assertGreater(ReviewPresence.states({'11': value})[11].since, 0)

    def test_should_ask_a_running_pass_to_stop(self) -> None:
        client = mock.Mock()
        client.hexists.return_value = True

        self.assertTrue(ReviewPresence(client=client).request_cancel('p', 11))

        (_, _, value), _ = client.hset.call_args
        self.assertEqual(
            ReviewPresence.states({'11': value})[11].state,
            ReviewPresence.CANCELLED,
        )

    def test_should_say_when_there_was_nothing_to_cancel(self) -> None:
        """The reader pressed a button on something that was true a
        moment ago. Not an error — an answer."""
        client = mock.Mock()
        client.hexists.return_value = False

        self.assertFalse(ReviewPresence(client=client).request_cancel('p', 11))
        client.hset.assert_not_called()

    def test_should_report_a_cancel_the_pass_can_act_on(self) -> None:
        client = mock.Mock()
        client.hget.return_value = '{"state": "cancelled", "since": 1.0}'

        self.assertTrue(ReviewPresence(client=client).is_cancelled('p', 11))

    def test_should_not_invent_a_cancel_when_redis_blinks(self) -> None:
        """A store that blinks must not stop a review nobody asked to
        stop."""
        client = mock.Mock()
        client.hget.side_effect = OSError('no route')

        self.assertFalse(ReviewPresence(client=client).is_cancelled('p', 11))

    def test_should_release_a_claim(self) -> None:
        client = mock.Mock()

        ReviewPresence(client=client).release('p', 11)

        client.hdel.assert_called_once()


class ReviewProgressTests(SimpleTestCase):
    """How a review addresses its steps. Everything else about them —
    the rendering, the trail, the broadcast — is `WorkProgress`, and is
    tested where it lives."""

    def test_should_key_its_steps_by_pull_request(self) -> None:
        trail = mock.Mock()
        trail.push.return_value = 1

        with mock.patch.object(ReviewProgress, '_publish'):
            ReviewProgress(
                project_id='p', pr_number=11, trail=trail,
            ).note('starting the sandbox')

        self.assertEqual(trail.push.call_args.args, (11, 'starting the sandbox'))

    def test_should_be_the_review_kind(self) -> None:
        """The panel and the socket both route on this."""
        self.assertEqual(ReviewProgress.kind, 'review')


class TaskCommentaryBodyTests(SimpleTestCase):
    def test_should_say_plainly_when_changes_were_asked_for(self) -> None:
        body = TaskCommentary.body(_summary(requested_changes=True))
        self.assertIn('Requesting changes', body)
        self.assertIn('/pull/11', body)

    def test_should_say_nothing_blocking_otherwise(self) -> None:
        self.assertIn(
            'Nothing blocking', TaskCommentary.body(_summary()),
        )

    def test_should_carry_the_summary_as_a_quote(self) -> None:
        self.assertIn('> One thing to fix.', TaskCommentary.body(_summary()))

    def test_should_count_only_what_there_is(self) -> None:
        self.assertEqual(
            TaskCommentary.counts(
                _summary(inline_count=0, summary_count=0),
            ),
            '',
        )
        self.assertIn(
            '1 inline note',
            TaskCommentary.counts(_summary(inline_count=1)),
        )


class ReviewOutcomeTests(TestCase):
    """The fan-out, and its order."""

    def setUp(self) -> None:
        self.task = mock.Mock(github_pr_number=11)
        self.recorder = mock.Mock()
        self.commentary = mock.Mock()
        self.notifier = mock.Mock()
        self.outcome = ReviewOutcome(
            self.task, recorder=self.recorder,
            commentary=self.commentary, notifier=self.notifier,
        )

    def test_should_record_mirror_and_notify_a_posted_review(self) -> None:
        self.outcome.reviewed(
            summary=_summary(), findings=[finding()], head_branch='feat',
        )

        self.recorder.record.assert_called_once()
        self.commentary.record_review.assert_called_once()
        self.notifier.notify_reviewed.assert_called_once()

    def test_should_comment_the_review_on_every_open_ticket_the_pull_request_carries(self) -> None:
        sibling = mock.Mock(pk='s', status='in_review')
        finished = mock.Mock(pk='f', status='done')
        self.task.pk = 't'
        self.task.status = 'in_review'
        with mock.patch(
            'apps.sprints.services.tasks.pull_request_tickets.PullRequestTickets.of',
            return_value=[self.task, sibling, finished],
        ), mock.patch('services.developer.review.delivery.outcome.TaskCommentary') as commentary:
            self.outcome.reviewed(summary=_summary(), findings=[finding()], head_branch='feat')

        self.assertEqual([call.args[0] for call in commentary.call_args_list], [sibling])
        commentary.return_value.record_review.assert_called_once()

    def test_should_record_a_pass_that_never_read_the_change(self) -> None:
        """So the done gate does not read an older commit's approval as
        this commit's."""
        self.outcome.unread(head_branch='feat', head_sha='b' * 40)

        _, kwargs = self.recorder.record.call_args
        self.assertEqual(kwargs['result'], 'incomplete')
        self.commentary.record_review.assert_not_called()

    def test_should_not_stamp_a_round_on_a_standstill(self) -> None:
        """Nothing read the code, and a verdict here would overwrite
        the real one from the pass that did."""
        self.outcome.standstill(
            pr_number=11, pr_url='u', head_sha='a' * 40, note='Nothing new.',
        )

        self.recorder.record.assert_not_called()
        self.commentary.record_note.assert_called_once()
        self.notifier.notify_no_changes.assert_called_once()

    def test_should_dedupe_the_standstill_note_on_the_commit(self) -> None:
        """Pressing the button four times on an unmoved branch is the
        habit being corrected — it must not produce four corrections."""
        self.outcome.standstill(
            pr_number=11, pr_url='u', head_sha='a' * 40, note='n',
        )

        _, kwargs = self.commentary.record_note.call_args
        self.assertEqual(kwargs['dedupe_key'], f'no-changes:{"a" * 40}')

    def test_should_note_when_the_last_round_went_unread(self) -> None:
        """Outside the round's transaction: it is an observation about
        a person, and losing it must not cost the verdict."""
        with mock.patch(
            'apps.github.signals.review_notes_unread',
        ) as signal:
            self.outcome.reviewed(
                summary=_summary(unaddressed=2, prior_findings=5),
                findings=[finding()], head_branch='feat',
            )

        _, kwargs = signal.send_robust.call_args
        self.assertEqual(kwargs['unaddressed'], 2)
        self.assertEqual(kwargs['prior'], 5)

    def test_should_not_let_a_failed_record_stop_delivery(self) -> None:
        self.recorder.record.side_effect = RuntimeError('db gone')

        self.outcome.reviewed(
            summary=_summary(), findings=[], head_branch='feat',
        )

        self.commentary.record_review.assert_called_once()

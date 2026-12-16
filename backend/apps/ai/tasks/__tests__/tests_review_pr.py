"""`ai.task_pr_review.run` — the pass, with the banner around it.

The task's own job is small: resolve the task, hold the banner up for
the duration, and report what happened. The reviewing is
`services.developer`'s and is tested there.

The banner is what these lock down. It has to be true for the whole
run and cleared however the run ends — including the endings the
reviewer handles by returning rather than raising, which is most of
them.
"""

from __future__ import annotations

from unittest import mock

from celery.exceptions import MaxRetriesExceededError
from django.test import SimpleTestCase

from apps.ai.tasks.review_pr import _Reviewing, run_task_pr_review
from services.developer.review.result import ReviewPass

class ReviewTaskTestCase(SimpleTestCase):
    def setUp(self) -> None:
        self.task = mock.Mock(pk='t-1', github_pr_number=11)
        self.task.sprint.project_id = 'p-1'
        self.developer = mock.Mock()
        # The sandbox fires `on_start` the moment it wins the checkout,
        # which is what promotes the banner from queued to reading.
        # `mock.DEFAULT` hands the answer back to whatever the test set
        # on `.return_value`, so every case gets the real bracket
        # without restating it.
        self.developer.review.side_effect = self._reviewing
        self.presence = mock.Mock()
        self.presence.claim.return_value = True
        # A bare Mock is truthy, and a truthy cancel mark would send
        # every test down the cancelled path.
        self.presence.is_cancelled.return_value = False
        self.broadcast = mock.Mock()
        # One log of both, so a test can say the tabs were told after
        # the presence set changed, not before.
        self.log = mock.Mock()
        self.log.attach_mock(self.presence, 'presence')
        self.log.attach_mock(self.broadcast, 'broadcast')

        # Lazy-imported inside the task, so patched at its source.
        self._patch('services.developer.ProjectSandboxDev',
                    mock.Mock(return_value=self.developer))
        self._patch(
            'apps.github.services.code_review.ReviewTarget.for_task',
            mock.Mock(return_value=self.task),
        )
        self._patch(
            'services.developer.review.delivery.ReviewPresence',
            mock.Mock(return_value=self.presence),
        )
        self._patch(
            'services.developer.review.delivery.ReviewBroadcast',
            mock.Mock(return_value=self.broadcast),
        )
        self.progress = mock.Mock()
        self._patch(
            'services.developer.review.delivery.ReviewProgress',
            mock.Mock(return_value=self.progress),
        )
        self.ticket = mock.Mock()
        self._patch('apps.sprints.services.live.TaskLive', mock.Mock(return_value=self.ticket))

    def _reviewing(self, *_args, on_start=None, **_kwargs):
        """Stand in for the sandbox. `on_start` fires only when the
        checkout was won — a pass that comes back BUSY never entered
        the lock, and reporting that it started reading is exactly the
        lie the hook exists to stop."""
        answer = self.developer.review.return_value
        busy = getattr(answer, 'reason', '') == ReviewPass.BUSY
        if on_start is not None and not busy:
            on_start()
        return mock.DEFAULT

    def _patch(self, target, double) -> None:
        patcher = mock.patch(target, double)
        patcher.start()
        self.addCleanup(patcher.stop)

    def _told(self) -> list[str]:
        """The changes to the presence set, and each time the tabs were told, in order."""
        watched = {'presence.claim', 'presence.mark', 'presence.release', 'broadcast.changed'}
        return [name for name, *_ in self.log.mock_calls if name in watched]

    def _pass(self, **over) -> ReviewPass:
        return ReviewPass(**{'head_sha': 'b' * 40, **over})


class BannerTests(ReviewTaskTestCase):
    def test_should_raise_and_lower_the_banner_around_a_review(
        self,
    ) -> None:
        self.developer.review.return_value = self._pass(
            findings=mock.Mock(findings=[]),
        )
        self.developer.publish_review.return_value = mock.Mock(event='COMMENT')

        run_task_pr_review(task_id='t-1')

        self.presence.release.assert_called_once_with('p-1', 11)
        self.assertEqual(self._told(), [
            'presence.claim', 'broadcast.changed',
            'presence.mark', 'broadcast.changed',
            'presence.release', 'broadcast.changed',
        ])

    def test_should_send_the_ticket_with_its_verdict_once_the_review_ends(self) -> None:
        self.developer.review.return_value = self._pass(findings=mock.Mock(findings=[]))
        self.developer.publish_review.return_value = mock.Mock(event='COMMENT')

        run_task_pr_review(task_id='t-1')

        self.ticket.publish.assert_called_once_with('t-1')

    def test_should_lower_the_banner_when_the_sandbox_explodes(
        self,
    ) -> None:
        """Otherwise it sits on somebody's screen until they reload."""
        self.developer.review.side_effect = RuntimeError('no checkout')

        result = run_task_pr_review(task_id='t-1')

        self.assertFalse(result['ok'])
        self.presence.release.assert_called_once_with('p-1', 11)
        self.assertEqual(self._told()[-2:], ['presence.release', 'broadcast.changed'])

    def test_should_not_let_a_failed_broadcast_become_the_error(
        self,
    ) -> None:
        self.developer.review.return_value = self._pass(
            findings=mock.Mock(findings=[]),
        )
        self.developer.publish_review.return_value = None
        # Queued and reading are told; telling them it finished fails.
        self.broadcast.changed.side_effect = [None, None, RuntimeError('no channel layer')]

        run_task_pr_review(task_id='t-1')  # no exception


class ProgressTests(ReviewTaskTestCase):
    """Between started and finished a read is minutes of nothing, and
    a banner claiming work is happening cannot support the claim. The
    steps are what the reader watches instead."""

    def _reviewed(self) -> None:
        self.developer.review.return_value = self._pass(
            findings=mock.Mock(findings=[]),
        )
        self.developer.publish_review.return_value = mock.Mock(event='COMMENT')

    def test_should_hand_the_read_somewhere_to_report(self) -> None:
        self._reviewed()

        run_task_pr_review(task_id='t-1')

        self.assertIs(
            self.developer.review.call_args.kwargs['on_event'],
            self.progress.step,
        )

    def test_should_clear_the_trail_when_the_claim_goes(self) -> None:
        """The panel is drawn from the claim, so there is nothing left
        for the trail to appear on — and the next review of the same
        pull request should not inherit these lines."""
        self._reviewed()

        run_task_pr_review(task_id='t-1')

        self.progress.clear.assert_called_once_with()

    def test_should_keep_the_trail_while_it_waits(self) -> None:
        """A queued pass is still the same pass. Clearing between
        retries would empty the panel it is about to fill."""
        self.developer.review.return_value = self._pass(
            reason=ReviewPass.BUSY,
        )

        _Reviewing(self.task).run(self.developer, 'You are Lars.')

        self.progress.clear.assert_not_called()


class ReadingStateTests(ReviewTaskTestCase):
    """The banner has to say reading while the reading happens.

    It used to be promoted after `review()` returned — so the whole of
    a multi-minute read reported as queued and only the publish counted
    as reading, which made the state worse than useless to anything
    trying to tell a reader what was going on.
    """

    def test_should_mark_it_reading_before_a_line_is_read(self) -> None:
        from services.developer.review.delivery import ReviewPresence

        marked_before_read: list[bool] = []

        def _reviewing(*_a, on_start=None, **_kw):
            on_start()
            marked_before_read.append(self.presence.mark.called)
            return self._pass(findings=mock.Mock(findings=[]))

        self.developer.review.side_effect = _reviewing
        self.developer.publish_review.return_value = None

        run_task_pr_review(task_id='t-1')

        self.assertEqual(marked_before_read, [True])
        self.presence.mark.assert_called_once_with(
            'p-1', 11, ReviewPresence.REVIEWING,
        )

    def test_should_stay_queued_while_the_checkout_is_busy(self) -> None:
        """A pass that never won the lock never started reading.

        `_Reviewing` directly rather than the task: a busy pass ends in
        a Celery retry, which is the task's business and not what this
        is holding."""
        self.developer.review.return_value = self._pass(
            reason=ReviewPass.BUSY,
        )

        _Reviewing(self.task).run(self.developer, 'You are Lars.')

        self.presence.mark.assert_not_called()
        self.presence.release.assert_not_called()


class CancellationTests(ReviewTaskTestCase):
    """Cancelling is a request the pass acts on, not a kill."""

    def setUp(self) -> None:
        super().setUp()
        self.rounds = mock.Mock()
        self._patch(
            'apps.github.services.code_review.CancelledRound',
            mock.Mock(return_value=self.rounds),
        )
        self.presence.is_cancelled.return_value = True

    def test_should_not_open_the_checkout_when_already_cancelled(
        self,
    ) -> None:
        """A pass cancelled while it sat in the retry queue must not
        spend a checkout — or any money — on the way out."""
        result = run_task_pr_review(task_id='t-1')

        self.developer.review.assert_not_called()
        self.assertEqual(result['reason'], 'cancelled')
        self.assertFalse(result['published'])

    def test_should_publish_nothing_when_cancelled_mid_read(self) -> None:
        """The read cannot be interrupted, so this is where a cancel
        lands: the work is thrown away and the pull request is left
        alone."""
        self.presence.is_cancelled.side_effect = [False, True]
        self.developer.review.side_effect = self._reviewing
        self.developer.review.return_value = self._pass(
            findings=mock.Mock(findings=[]),
        )

        result = run_task_pr_review(task_id='t-1')

        self.developer.publish_review.assert_not_called()
        self.assertEqual(result['reason'], 'cancelled')

    def test_should_record_the_pass_somebody_called_off(self) -> None:
        """A requested review that vanished without trace reads as
        though it was never asked for."""
        run_task_pr_review(task_id='t-1')

        self.rounds.record.assert_called_once()

    def test_should_lower_the_banner_on_the_way_out(self) -> None:
        run_task_pr_review(task_id='t-1')

        self.presence.release.assert_called_once_with('p-1', 11)
        self.assertEqual(self._told()[-2:], ['presence.release', 'broadcast.changed'])


class ReportingTests(ReviewTaskTestCase):
    def test_should_report_a_standstill_as_a_success(self) -> None:
        """Nothing was posted, but the apprentice was answered — that
        is the pass working, not failing."""
        self.developer.review.return_value = self._pass(
            reason=ReviewPass.STANDSTILL, note='Nothing has changed.',
        )
        self.developer.publish_review.return_value = None

        result = run_task_pr_review(task_id='t-1')

        self.assertTrue(result['ok'])
        self.assertEqual(result['reason'], 'no_changes')
        self.assertFalse(result['published'])

    def test_should_report_a_pass_that_never_read_the_change(self) -> None:
        self.developer.review.return_value = self._pass(
            reason=ReviewPass.UNAVAILABLE,
        )
        self.developer.publish_review.return_value = None

        result = run_task_pr_review(task_id='t-1')

        self.assertFalse(result['ok'])
        self.assertEqual(result['reason'], 'pr_unavailable')

    def test_should_count_the_findings_it_posted(self) -> None:
        self.developer.review.return_value = self._pass(
            findings=mock.Mock(findings=[1, 2, 3]),
        )
        self.developer.publish_review.return_value = mock.Mock(
            event='REQUEST_CHANGES',
        )

        result = run_task_pr_review(task_id='t-1')

        self.assertEqual(result['findings'], 3)
        self.assertEqual(result['event'], 'REQUEST_CHANGES')


class DryRunTests(ReviewTaskTestCase):
    def test_should_neither_publish_nor_raise_a_banner(self) -> None:
        """The point of `publish=False`: try a prompt change against a
        real pull request without spending anyone's attention on it."""
        self.developer.review.return_value = self._pass(
            findings=mock.Mock(findings=[1]),
        )

        result = run_task_pr_review(task_id='t-1', publish=False)

        self.assertTrue(result['ok'])
        self.assertFalse(result['published'])
        self.developer.publish_review.assert_not_called()
        self.presence.claim.assert_not_called()
        self.broadcast.changed.assert_not_called()


class DuplicateTests(ReviewTaskTestCase):
    def test_should_stand_down_when_one_is_already_running(self) -> None:
        """A board transition and a "re-request review" click landing
        together. The second would read the same commit and reach the
        same answer."""
        self.presence.claim.return_value = False

        result = run_task_pr_review(task_id='t-1')

        self.assertTrue(result['ok'])
        self.assertEqual(result['reason'], 'already_reviewing')
        self.developer.review.assert_not_called()
        self.broadcast.changed.assert_not_called()

    def test_should_not_clear_a_banner_it_did_not_raise(self) -> None:
        """The pass that is still running owns it."""
        self.presence.claim.return_value = False

        run_task_pr_review(task_id='t-1')

        self.presence.release.assert_not_called()
        self.broadcast.changed.assert_not_called()


class QueueingTests(ReviewTaskTestCase):
    """A project has one checkout and one pass at a time in it, so a
    second review waits rather than being dropped."""

    def _busy(self) -> None:
        self.developer.review.return_value = self._pass(
            reason=ReviewPass.BUSY,
        )

    def test_should_wait_rather_than_give_up(self) -> None:
        self._busy()
        reviewing = _Reviewing(self.task)

        reviewing.run(self.developer, 'You are Lars.')

        self.assertTrue(reviewing.waiting)

    def test_should_tell_them_it_is_queued_before_it_starts(self) -> None:
        """A button that appears to have done nothing is the thing
        this prevents."""
        self._busy()

        _Reviewing(self.task).run(self.developer, 'You are Lars.')

        self.assertEqual(self._told(), ['presence.claim', 'broadcast.changed'])

    def test_should_keep_the_claim_while_it_waits(self) -> None:
        """Releasing would flicker the banner off and let a duplicate
        claim the pull request while this one is only sleeping."""
        self._busy()

        _Reviewing(self.task).run(self.developer, 'You are Lars.')

        self.presence.release.assert_not_called()
        self.assertEqual(self.broadcast.changed.call_count, 1)

    def test_should_say_it_is_reading_once_the_checkout_is_free(
        self,
    ) -> None:
        self.developer.review.return_value = self._pass(
            findings=mock.Mock(findings=[]),
        )
        self.developer.publish_review.return_value = mock.Mock(event='')

        reviewing = _Reviewing(self.task)
        reviewing.run(self.developer, 'You are Lars.')

        self.assertFalse(reviewing.waiting)
        self.assertEqual(self._told()[:4], [
            'presence.claim', 'broadcast.changed', 'presence.mark', 'broadcast.changed',
        ])


class ResumingTests(ReviewTaskTestCase):
    """A retry is the same pass waking up, not a second one.

    It holds the claim it took the first time round, on purpose. Asking
    for that claim again is refused by the entry it is holding — so the
    pass stood down as a duplicate of itself, the review was never run,
    and the banner sat there with nothing left to take it down.
    """

    def test_should_pick_up_the_claim_it_is_already_holding(self) -> None:
        self.developer.review.return_value = self._pass(
            findings=mock.Mock(findings=[]),
        )
        self.developer.publish_review.return_value = mock.Mock(event='')

        _Reviewing(self.task, resuming=True).run(
            self.developer, 'You are Lars.',
        )

        self.presence.claim.assert_not_called()
        self.developer.review.assert_called_once()
        self.presence.release.assert_called_once_with('p-1', 11)

    def test_should_still_bow_out_when_it_wakes_cancelled(self) -> None:
        """The retry is where a cancel on a queued review lands."""
        self._patch(
            'apps.github.services.code_review.CancelledRound',
            mock.Mock(return_value=mock.Mock()),
        )
        self.presence.is_cancelled.return_value = True

        result = _Reviewing(self.task, resuming=True).run(
            self.developer, 'You are Lars.',
        )

        self.assertEqual(result['reason'], 'cancelled')
        self.developer.review.assert_not_called()
        self.presence.release.assert_called_once_with('p-1', 11)


class WaitedTooLongTests(ReviewTaskTestCase):
    """Half an hour of waiting means the holder is stuck, not slow."""

    def setUp(self) -> None:
        super().setUp()
        self.developer.review.return_value = self._pass(
            reason=ReviewPass.BUSY,
        )

    def test_should_take_the_banner_down_when_it_stops_waiting(
        self,
    ) -> None:
        reviewing = _Reviewing(self.task)
        reviewing.run(self.developer, 'You are Lars.')

        reviewing.stop_waiting()

        self.presence.release.assert_called_once_with('p-1', 11)
        self.assertEqual(self._told()[-2:], ['presence.release', 'broadcast.changed'])

    def test_should_answer_honestly_once_the_retries_run_out(self) -> None:
        with mock.patch.object(
            run_task_pr_review, 'retry',
            side_effect=MaxRetriesExceededError(),
        ):
            result = run_task_pr_review(task_id='t-1')

        self.assertFalse(result['ok'])
        self.assertEqual(result['reason'], 'checkout_never_freed')
        self.presence.release.assert_called_once_with('p-1', 11)


class NoTaskTests(SimpleTestCase):
    def test_should_do_nothing_without_a_task(self) -> None:
        with mock.patch(
            'apps.github.services.code_review.ReviewTarget.for_task',
            return_value=None,
        ):
            result = run_task_pr_review(task_id='gone')

        self.assertEqual(result['reason'], 'no_task_with_pull_request')

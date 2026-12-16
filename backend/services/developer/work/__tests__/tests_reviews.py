"""`Reviews` — how long a review holds the checkout, and what it hands the reviewer."""

from __future__ import annotations

from pathlib import Path
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from services.developer.container import AtCapacity
from services.developer.review.result import ReviewPass
from services.developer.work.reviews import Reviews
from services.developer.work.__tests__.work_double import CHECKOUT, FakeCheckout, work_double

REVIEWER = 'services.developer.work.reviews.CodeReviewer'


class ReviewLockTests(SimpleTestCase):
    """The lock exists because a refresh resets the working tree an agent is
    reading. A ground with a clone of its own stops reading it the moment it
    has that clone, so holding the lock after that only stops the next
    review of the project from starting."""

    def _review(self, ground=None) -> FakeCheckout:
        checkout = FakeCheckout()
        with patch(REVIEWER) as reviewer:
            reviewer.return_value.review.side_effect = lambda: checkout.held.append('read')
            Reviews(work_double(checkout=checkout)).review(MagicMock(), ground=ground)
        return checkout

    def test_should_let_go_before_reading_with_a_clone_of_its_own(self) -> None:
        checkout = self._review(MagicMock(needs_checkout=False))

        self.assertEqual(checkout.held, ['in', 'out', 'read'])

    def test_should_hold_it_through_a_read_from_a_worktree(self) -> None:
        """A worktree is cut from the checkout and needs it to hold still."""
        checkout = self._review(MagicMock(needs_checkout=True))

        self.assertEqual(checkout.held, ['in', 'read', 'out'])

    def test_should_hold_it_when_no_ground_was_given(self) -> None:
        """The default is a worktree, so the default holds it."""
        self.assertEqual(self._review().held, ['in', 'read', 'out'])

    def test_should_refresh_the_checkout_under_the_lock_either_way(self) -> None:
        checkout = self._review(MagicMock(needs_checkout=False))

        checkout.ensure_ready.assert_called_once()

    def test_should_come_back_as_busy_over_a_held_checkout(self) -> None:
        with patch(REVIEWER) as reviewer:
            outcome = Reviews(work_double(checkout=FakeCheckout(won=False))).review(MagicMock())

        self.assertEqual(outcome.reason, ReviewPass.BUSY)
        reviewer.assert_not_called()


class ReviewNoRoomTests(SimpleTestCase):
    """A full node is not a failed review: nothing is broken and the work is
    still entirely possible."""

    def _review(self, error):
        ground = MagicMock(needs_checkout=False)
        with patch(REVIEWER) as reviewer:
            reviewer.return_value.review.side_effect = error
            return Reviews(work_double()).review(MagicMock(), ground=ground), ground

    def test_should_come_back_as_busy(self) -> None:
        outcome, ground = self._review(AtCapacity('full'))

        self.assertEqual(outcome.reason, ReviewPass.BUSY)
        ground.close.assert_called_once()

    def test_should_let_a_real_failure_through(self) -> None:
        with self.assertRaises(RuntimeError):
            self._review(RuntimeError('boom'))


class ReviewerCallersTests(SimpleTestCase):
    """Every path that builds a reviewer hands it the checkout, made current.

    A caller that left `cwd` out fell over with a `TypeError` that no test
    saw, because the callers are mocked wherever they are exercised.
    """

    def _cwd(self, act) -> Path:
        with patch(REVIEWER) as reviewer:
            act(Reviews(work_double()))
        return reviewer.call_args.kwargs['cwd']

    def test_should_read_from_the_checkout(self) -> None:
        self.assertEqual(self._cwd(lambda reviews: reviews.review(MagicMock())), CHECKOUT)

    def test_should_publish_from_the_checkout(self) -> None:
        self.assertEqual(self._cwd(lambda reviews: reviews.publish(MagicMock(), MagicMock())), CHECKOUT)

    def test_should_reply_from_the_checkout(self) -> None:
        self.assertEqual(self._cwd(lambda reviews: reviews.reply(MagicMock())), CHECKOUT)

    def test_should_close_the_ground_once_published(self) -> None:
        ground = MagicMock()
        with patch(REVIEWER):
            Reviews(work_double()).publish(MagicMock(), MagicMock(), ground=ground)

        ground.close.assert_called_once()

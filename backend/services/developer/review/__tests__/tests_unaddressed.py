"""`Unaddressed` — what the last round said and this push ignored.

The signal feeds somebody's growth record, so it errs towards saying
nothing. Only provable non-action counts: a line nobody edited.
"""

from __future__ import annotations

from django.test import SimpleTestCase

from services.developer.review.prior.prior import (
    PriorFinding, PriorReplyLine,
)
from services.developer.review.prior.unaddressed import Unaddressed


def _finding(**over) -> PriorFinding:
    return PriorFinding(**{
        'path': 'app/views.py', 'line': 12,
        'body': 'Unbounded query', 'commit_sha': 'a' * 40,
        **over,
    })


class UnaddressedTests(SimpleTestCase):
    def test_should_report_a_line_the_push_never_touched(self) -> None:
        ignored = Unaddressed.among([_finding()], {'app/views.py': {40}})

        self.assertEqual(len(ignored), 1)

    def test_should_clear_a_line_the_push_changed(self) -> None:
        """Whether the change was any good is the next review's
        question, not this one's."""
        self.assertEqual(
            Unaddressed.among([_finding()], {'app/views.py': {12, 13}}), [],
        )

    def test_should_clear_a_finding_they_argued_with(self) -> None:
        """The review honours pushback — a finding left standing
        because they made a case is good engineering, and marking it
        would punish the behaviour the review teaches."""
        argued = _finding(replies=(
            PriorReplyLine('apprentice', 'This path cannot be reached.'),
        ))

        self.assertEqual(
            Unaddressed.among([argued], {'app/views.py': {40}}), [],
        )

    def test_should_clear_a_finding_with_no_line_to_check(self) -> None:
        """Summary-only findings were never anchored, so there is no
        line to say whether anybody went near them."""
        self.assertEqual(
            Unaddressed.among([_finding(line=None)], {}), [],
        )

    def test_should_report_only_the_untouched_ones(self) -> None:
        ignored = Unaddressed.among(
            [
                _finding(line=12),
                _finding(line=99),
                _finding(path='other.py', line=3),
            ],
            {'app/views.py': {12}},
        )

        self.assertEqual(
            [(f.path, f.line) for f in ignored],
            [('app/views.py', 99), ('other.py', 3)],
        )

    def test_should_report_nothing_on_a_first_review(self) -> None:
        self.assertEqual(Unaddressed.among((), {}), [])

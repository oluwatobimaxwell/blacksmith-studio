"""The watermark for work that happened before anything recorded it.

Every member who was working before the stamp existed reads as
`never`, which on a roster sorted by who needs looking at puts the
busiest people at the top. So the same signals are read backwards
once, out of the tables that already hold them.
"""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.github.models import CommentRole, PullRequest, ReviewComment
from apps.projects.models import Archetype, Project, SetupPath, Specialization
from apps.sprints.models import (
    Sprint,
    SprintEvent,
    SprintEventAction,
    SprintStatus,
    Task,
    TaskStatus,
)

from apps.organizations.models import Enrollment
from apps.organizations.services import MemberActivityBackfill
from apps.organizations.__tests__.factories import make_academy, make_enrollment, make_user


class MemberActivityBackfillTests(TestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.dev = make_user(email='dev@x.io')
        make_enrollment(self.org, user=self.dev)
        self.project = Project.objects.create(
            user=self.dev, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
            organization=self.org,
        )
        today = timezone.now().date()
        self.sprint = Sprint.objects.create(
            project=self.project, name='S', code='TXN', number=1,
            status=SprintStatus.ACTIVE,
            start_date=today, end_date=today + timedelta(days=14),
        )
        self.task = Task.objects.create(
            sprint=self.sprint, code='TXN-001', title='Add button',
            status=TaskStatus.IN_REVIEW, assignee_user=self.dev,
        )

    def _clear(self) -> None:
        """What a row written before the stamp existed looks like."""
        Enrollment.objects.filter(organization=self.org).update(
            last_active_at=None,
        )

    def _watermark(self):
        return Enrollment.objects.get(
            organization=self.org, user=self.dev,
        ).last_active_at

    def _board_event(self, *, when) -> None:
        event = SprintEvent.objects.create(
            sprint=self.sprint, task=self.task,
            action=SprintEventAction.TASK_STATUS_CHANGED,
            actor_user=self.dev, payload={'to': 'in_review'},
        )
        SprintEvent.objects.filter(pk=event.pk).update(created_at=when)

    def _pull_request(self, *, opened, merged=None) -> PullRequest:
        return PullRequest.objects.create(
            project=self.project, task=self.task, pr_number=11,
            repo_full_name='octo/repo', head_branch='TXN-001',
            opened_at=opened, merged_at=merged,
        )

    def test_should_recover_work_from_the_board(self) -> None:
        when = timezone.now() - timedelta(days=3)
        self._board_event(when=when)
        self._clear()

        MemberActivityBackfill().run()

        self.assertAlmostEqual(
            self._watermark(), when, delta=timedelta(seconds=2),
        )

    def test_should_recover_a_pull_request_nobody_merged(self) -> None:
        when = timezone.now() - timedelta(days=5)
        self._pull_request(opened=when)
        self._clear()

        MemberActivityBackfill().run()

        self.assertAlmostEqual(
            self._watermark(), when, delta=timedelta(seconds=2),
        )

    def test_should_recover_an_answer_to_a_review(self) -> None:
        # The week where the only thing they did was reply to Lars.
        when = timezone.now() - timedelta(days=2)
        pr = self._pull_request(opened=timezone.now() - timedelta(days=9))
        ReviewComment.objects.create(
            pull_request=pr, role=CommentRole.USER,
            body='Renamed it, good catch.', posted_at=when,
        )
        self._clear()

        MemberActivityBackfill().run()

        self.assertAlmostEqual(
            self._watermark(), when, delta=timedelta(seconds=2),
        )

    def test_should_take_the_latest_of_everything_it_finds(self) -> None:
        recent = timezone.now() - timedelta(days=1)
        self._board_event(when=timezone.now() - timedelta(days=12))
        self._pull_request(opened=timezone.now() - timedelta(days=8))
        pr_when = recent
        ReviewComment.objects.create(
            pull_request=PullRequest.objects.first(),
            role=CommentRole.USER, body='Done.', posted_at=pr_when,
        )
        self._clear()

        MemberActivityBackfill().run()

        self.assertAlmostEqual(
            self._watermark(), recent, delta=timedelta(seconds=2),
        )

    def test_should_report_what_each_organisation_came_to(self) -> None:
        # The run covers the whole estate in one go, by hand, at an
        # hour when nobody is watching a spinner. It has to say where
        # it has got to.
        self._board_event(when=timezone.now() - timedelta(days=3))
        make_enrollment(self.org, user=make_user(email='idle@x.io'))
        self._clear()

        [result] = MemberActivityBackfill().run()

        self.assertEqual(result.name, self.org.name)
        self.assertEqual(result.pending, 2)
        self.assertEqual(result.filled, 1)
        self.assertEqual(result.untouched, 1)

    def test_should_write_nothing_on_a_dry_run(self) -> None:
        # The same numbers, so a rehearsal says what the real run will
        # do rather than something adjacent to it.
        self._board_event(when=timezone.now() - timedelta(days=3))
        self._clear()

        [result] = MemberActivityBackfill().run(commit=False)

        self.assertEqual(result.filled, 1)
        self.assertIsNone(self._watermark())

    def test_should_leave_a_row_that_already_knows(self) -> None:
        # Idempotent: what the stamp has recorded since is the better
        # answer, and a second run must not walk it back to history.
        known = timezone.now() - timedelta(hours=1)
        self._board_event(when=timezone.now() - timedelta(days=30))
        Enrollment.objects.filter(organization=self.org, user=self.dev).update(
            last_active_at=known,
        )

        results = MemberActivityBackfill().run()

        self.assertEqual(sum(r.filled for r in results), 0)
        self.assertAlmostEqual(
            self._watermark(), known, delta=timedelta(seconds=2),
        )

    def test_should_leave_somebody_who_has_never_worked_alone(self) -> None:
        self._clear()

        MemberActivityBackfill().run()

        self.assertIsNone(self._watermark())

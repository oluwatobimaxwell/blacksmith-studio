"""Tests for `PR_REVIEW_COMPLETED` — the apprentice hears about their
own review.

The gap this closes: a finished review lands on the PR, in the task
thread, and on the board chip, and none of them reach out. The task
thread mirror is authored by Lars, and `TASK_COMMENT_POSTED`
deliberately skips agent-authored comments, so nothing fired.
"""

from __future__ import annotations

from django.test import TestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.notifications.enums import (
    NotificationCategory, NotificationEvent,
)
from apps.notifications.handlers.tasks.pr_review_completed import (
    PrReviewCompletedNotification,
)
from apps.notifications.models import NotificationReceipt
from apps.notifications.services import NotificationDispatcher
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.sprints.__tests__.factories import (
    make_sprint, make_user as make_sprints_user,
)
from apps.sprints.models import Task


def _context(**over) -> dict:
    ctx = {
        'task_id': '',
        'project_id': '',
        'sprint_id': '',
        'pr_number': 41,
        'pr_url': 'https://github.com/octo/repo/pull/41',
        'verdict': 'changes_requested',
        'findings_total': 3,
        'summary': 'Hold this one. The empty-list divide is the blocker.',
    }
    ctx.update(over)
    return ctx


class PrReviewCompletedHandlerTests(StandInTeam, TestCase):
    def setUp(self) -> None:
        self.user = make_sprints_user()
        self.project = Project.objects.create(
            user=self.user, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
            repo_full_name='octo/repo',
            github_installation_id=4242,
        )
        self.sprint = make_sprint(self.project)
        self.task = Task.objects.create(
            sprint=self.sprint, title='Add reviews endpoint',
            code='ATL-7', status='in_review',
            github_pr_number=41, assignee_user=self.user,
        )

    def _ctx(self, **over) -> dict:
        return _context(
            task_id=str(self.task.pk),
            project_id=str(self.project.pk),
            sprint_id=str(self.sprint.pk),
            **over,
        )

    def test_should_sit_in_the_reviews_category(self) -> None:
        self.assertEqual(
            PrReviewCompletedNotification.category,
            NotificationCategory.REVIEWS_GROWTH,
        )

    def test_should_lead_with_the_verdict_not_the_reviewer(self) -> None:
        # Read at a glance in a list, the useful half is what the
        # apprentice now has to do — not that a review happened.
        out = PrReviewCompletedNotification.prerender(
            user=self.user, context=self._ctx(),
        )

        self.assertEqual(out['title'], 'Lars asked for 3 changes on ATL-7')

    def test_should_say_approved_when_nothing_blocks(self) -> None:
        out = PrReviewCompletedNotification.prerender(
            user=self.user,
            context=self._ctx(verdict='approved', findings_total=0),
        )

        self.assertEqual(out['title'], 'Lars approved ATL-7')

    def test_should_singularise_a_lone_finding(self) -> None:
        out = PrReviewCompletedNotification.prerender(
            user=self.user, context=self._ctx(findings_total=1),
        )

        self.assertEqual(out['title'], 'Lars asked for 1 change on ATL-7')

    def test_should_carry_lars_summary_as_the_preview(self) -> None:
        # The notification should say something, not just ring a bell.
        out = PrReviewCompletedNotification.prerender(
            user=self.user, context=self._ctx(),
        )

        self.assertIn('empty-list divide', out['body'])

    def test_should_deep_link_to_the_task(self) -> None:
        out = PrReviewCompletedNotification.prerender(
            user=self.user, context=self._ctx(),
        )

        self.assertIn(str(self.task.pk), out['action_url'])
        self.assertIn(str(self.project.pk), out['action_url'])

    def test_should_fall_back_to_the_pr_when_no_task_route(self) -> None:
        out = PrReviewCompletedNotification.prerender(
            user=self.user,
            context=_context(task_id='', project_id='', sprint_id=''),
        )

        self.assertEqual(
            out['action_url'], 'https://github.com/octo/repo/pull/41',
        )

    def test_email_should_carry_the_summary_and_lars_avatar(self) -> None:
        # "Make it real": the email is signed by the teammate who
        # wrote the review and quotes him verbatim, rather than being
        # a doorbell from "The Blacksmith team".
        NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.PR_REVIEW_COMPLETED,
            subject_id=f'{self.task.pk}:abc123',
            context=self._ctx(),
        )
        receipt = NotificationReceipt.objects.get()

        payload = PrReviewCompletedNotification(receipt).render()

        self.assertIn('empty-list divide', payload.email_html)
        # Twice: once beside the quote, once on the signature. The
        # base template signs with the brand mark; this email is from
        # a teammate, so it overrides that.
        self.assertEqual(payload.email_html.count('agents/lars.png'), 2)
        self.assertIn('Reviewed your pull request', payload.email_html)
        self.assertIn('ATL-7', payload.email_html)
        self.assertIn('pull/41', payload.email_html)
        self.assertEqual(
            payload.email_subject, 'Lars asked for 3 changes on ATL-7',
        )


class ReviewNotifierTests(StandInTeam, TestCase):
    """The emit side — `ReviewNotifier` resolves the owner and fires.

    Keyed on the task now rather than on a project and a number: the
    reviewer only ever runs against a ticket, so the notifier is handed
    the one it ran for instead of looking it up again.
    """

    def setUp(self) -> None:
        self.user = make_sprints_user()
        self.project = Project.objects.create(
            user=self.user, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
            repo_full_name='octo/repo',
            github_installation_id=4242,
        )
        self.sprint = make_sprint(self.project)

    def _task(self, **over) -> Task:
        fields = {
            'sprint': self.sprint, 'title': 't', 'code': 'ATL-1',
            'status': 'in_review', 'github_pr_number': 41,
            'assignee_user': self.user,
        }
        fields.update(over)
        return Task.objects.create(**fields)

    @staticmethod
    def _summary(**over):
        from services.developer.review.delivery import ReviewSummary

        fields = {
            'pr_number': 41,
            'pr_url': 'https://github.com/octo/repo/pull/41',
            'summary': 'Two things to fix.',
            'findings_total': 2,
            'inline_count': 2,
            'summary_count': 0,
            'requested_changes': True,
            'verdict': 'changes_requested',
            'head_sha': 'a' * 40,
        }
        fields.update(over)
        return ReviewSummary(**fields)

    def _notify(self, task: Task, **over) -> None:
        from services.developer.review.delivery import ReviewNotifier

        ReviewNotifier(task).notify_reviewed(self._summary(**over))

    def test_should_notify_the_assignee(self) -> None:
        self._notify(self._task())

        receipt = NotificationReceipt.objects.get()
        self.assertEqual(receipt.user_id, self.user.id)
        self.assertEqual(
            receipt.event_kind, NotificationEvent.PR_REVIEW_COMPLETED,
        )

    def test_should_fall_back_to_the_project_owner(self) -> None:
        # A fully agent-run task still belongs to somebody.
        self._notify(
            self._task(assignee_user=None, assignee_agent_slug='mei'),
        )

        self.assertEqual(
            NotificationReceipt.objects.get().user_id, self.user.id,
        )

    def test_should_send_once_per_review_round(self) -> None:
        # A retried delivery for the same round must not double-ping;
        # a genuine re-review on a new commit must.
        task = self._task()

        self._notify(task)
        self._notify(task)
        self.assertEqual(NotificationReceipt.objects.count(), 1)

        self._notify(task, head_sha='b' * 40)
        self.assertEqual(NotificationReceipt.objects.count(), 2)

    def test_should_mark_the_older_review_read_when_a_newer_one_lands(self) -> None:
        task = self._task()
        self._notify(task)

        self._notify(task, head_sha='b' * 40)

        older, newer = NotificationReceipt.objects.order_by('created_at')
        self.assertIsNotNone(older.read_at)
        self.assertIsNone(newer.read_at)

    def test_should_leave_another_task_s_review_unread(self) -> None:
        self._notify(self._task())

        self._notify(self._task(code='ATL-2'), head_sha='b' * 40)

        self.assertEqual(
            NotificationReceipt.objects.filter(read_at__isnull=True).count(), 2,
        )

    def test_should_tell_them_when_the_branch_had_not_moved(self) -> None:
        # The round that was declined is the one they are most likely
        # to be waiting on — they pressed a button and by every signal
        # available to them it worked.
        from services.developer.review.delivery import ReviewNotifier

        ReviewNotifier(self._task()).notify_no_changes(
            pr_number=41,
            pr_url='https://github.com/octo/repo/pull/41',
            head_sha='a' * 40,
            note='Nothing has changed since I last read this.',
        )

        self.assertEqual(
            NotificationReceipt.objects.get().event_kind,
            NotificationEvent.PR_REVIEW_NO_CHANGES,
        )

    def test_should_never_raise_into_the_review(self) -> None:
        # The posted GitHub review is the artifact that matters. A
        # notifications failure must not turn it into an error.
        self._notify(self._task(), verdict=object(), head_sha=None)

        # No exception escaped; that is the assertion.
        self.assertEqual(NotificationReceipt.objects.count(), 0)

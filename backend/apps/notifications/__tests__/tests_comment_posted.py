"""Tests for `TASK_COMMENT_POSTED` — fires when another human writes
a comment on the apprentice's task.

Two surfaces:
  - The signal receiver (`_notify_on_comment`) — human authors only,
    skips agent-authored comments, skips self-comments, skips updates.
  - The handler (`TaskCommentPostedNotification`) — prerenders a
    title + body + deep-link to the task.
"""

from __future__ import annotations

from datetime import date, timedelta
from unittest import mock

from django.contrib.contenttypes.models import ContentType
from django.test import TestCase, override_settings

from apps.comments.models import Comment
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus
from apps.users.models import CustomUser

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.tasks.task_comment_posted import (
    TaskCommentPostedNotification,
)
from apps.notifications.models import NotificationReceipt


def _seed_user_and_project() -> tuple[CustomUser, Project]:
    user = CustomUser.objects.create_user(
        email='tc@example.com', password='x', first_name='Mae',
    )
    project = Project.objects.create(
        user=user, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    return user, project


def _seed_task(project: Project) -> Task:
    today = date.today()
    sprint = Sprint.objects.create(
        project=project, number=1, code='ATL', name='Foundations',
        status=SprintStatus.ACTIVE,
        start_date=today, end_date=today + timedelta(days=14),
    )
    return Task.objects.create(
        sprint=sprint, title='Wire billing', code='ATL-7',
        status=TaskStatus.IN_REVIEW,
    )


def _post_task_comment(
    task: Task,
    *,
    body: str,
    author_user: CustomUser | None = None,
    author_agent_slug: str = '',
) -> Comment:
    task_ct = ContentType.objects.get_for_model(Task)
    return Comment.objects.create(
        subject_type=task_ct,
        subject_id=task.id,
        body=body,
        author_user=author_user,
        author_agent_slug=author_agent_slug,
    )


@override_settings(FRONTEND_URL='https://app.test', INSTANCE_APPS='user')
class CommentSignalTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()
        self.task = _seed_task(self.project)

    def test_should_fire_when_another_human_comments(self) -> None:
        other = CustomUser.objects.create_user(
            email='admin@example.com', password='x', first_name='Tomi',
        )
        _post_task_comment(
            self.task, body='Re-test on Safari before merging.',
            author_user=other,
        )
        receipts = NotificationReceipt.objects.filter(
            user=self.user,
            event_kind=NotificationEvent.TASK_COMMENT_POSTED.value,
        )
        self.assertEqual(receipts.count(), 1)
        receipt = receipts.first()
        self.assertIn('Tomi', receipt.title)
        self.assertIn('Wire billing', receipt.title)
        self.assertIn('Re-test on Safari', receipt.body)
        self.assertIn(
            f'/{self.project.id}/sprints/{self.task.sprint_id}/'
            f'tasks/{self.task.id}',
            receipt.action_url,
        )

    def test_should_not_fire_when_agent_comments(self) -> None:
        _post_task_comment(
            self.task,
            body='Posted a review on #7.',
            author_agent_slug='lars',
        )
        self.assertFalse(
            NotificationReceipt.objects.filter(
                event_kind=NotificationEvent.TASK_COMMENT_POSTED.value,
            ).exists(),
        )

    def test_should_not_fire_for_self_comment(self) -> None:
        _post_task_comment(
            self.task, body='Spent the afternoon on this.',
            author_user=self.user,
        )
        self.assertFalse(
            NotificationReceipt.objects.filter(
                user=self.user,
                event_kind=NotificationEvent.TASK_COMMENT_POSTED.value,
            ).exists(),
        )

    def test_should_not_fire_on_update(self) -> None:
        other = CustomUser.objects.create_user(
            email='ed@example.com', password='x', first_name='Ed',
        )
        comment = _post_task_comment(
            self.task, body='first', author_user=other,
        )
        NotificationReceipt.objects.all().delete()
        comment.body = 'edited'
        comment.save(update_fields=['body', 'updated_at'])
        self.assertFalse(
            NotificationReceipt.objects.filter(
                event_kind=NotificationEvent.TASK_COMMENT_POSTED.value,
            ).exists(),
        )

    def test_dispatcher_failure_does_not_break_comment_write(self) -> None:
        other = CustomUser.objects.create_user(
            email='fx@example.com', password='x', first_name='Fx',
        )
        with mock.patch(
            'apps.notifications.services.NotificationDispatcher.dispatch',
            side_effect=RuntimeError('boom'),
        ):
            comment = _post_task_comment(
                self.task, body='Anything.', author_user=other,
            )
            self.assertIsNotNone(comment.pk)

    def test_same_author_same_day_debounces(self) -> None:
        other = CustomUser.objects.create_user(
            email='rev@example.com', password='x', first_name='Rev',
        )
        for body in ('first', 'second', 'third'):
            _post_task_comment(
                self.task, body=body, author_user=other,
            )
        receipts = NotificationReceipt.objects.filter(
            user=self.user,
            event_kind=NotificationEvent.TASK_COMMENT_POSTED.value,
        )
        self.assertEqual(receipts.count(), 1)


@override_settings(FRONTEND_URL='https://app.test', INSTANCE_APPS='user')
class CommentMemberRecipientTests(TestCase):
    """On a shared project the comment goes to the task's assigned
    member, not the project owner."""

    def setUp(self) -> None:
        self.owner, self.project = _seed_user_and_project()
        self.member = CustomUser.objects.create_user(
            email='member@example.com', password='x', first_name='Bola',
        )
        self.other = CustomUser.objects.create_user(
            email='reviewer@example.com', password='x', first_name='Rev',
        )
        self.task = _seed_task(self.project)
        self.task.assignee_user = self.member
        self.task.save(update_fields=['assignee_user'])

    def _kind(self):
        return NotificationEvent.TASK_COMMENT_POSTED.value

    def test_should_notify_assigned_member_not_owner(self) -> None:
        _post_task_comment(
            self.task, body='Requesting changes on your task.',
            author_user=self.other,
        )
        self.assertEqual(
            NotificationReceipt.objects.filter(
                user=self.member, event_kind=self._kind(),
            ).count(),
            1,
        )
        self.assertFalse(
            NotificationReceipt.objects.filter(
                user=self.owner, event_kind=self._kind(),
            ).exists(),
        )

    def test_should_skip_members_own_comment(self) -> None:
        _post_task_comment(
            self.task, body='On it.', author_user=self.member,
        )
        self.assertFalse(
            NotificationReceipt.objects.filter(
                event_kind=self._kind(),
            ).exists(),
        )


@override_settings(FRONTEND_URL='https://app.test', INSTANCE_APPS='user')
class CommentHandlerTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()
        self.task = _seed_task(self.project)
        self.other = CustomUser.objects.create_user(
            email='rev2@example.com', password='x', first_name='Rev',
        )

    def test_prerender_builds_title_body_url(self) -> None:
        comment = _post_task_comment(
            self.task,
            body='Reviewed #7. The cache-key collapse is the only '
                 'blocker — see inline.',
            author_user=self.other,
        )
        result = TaskCommentPostedNotification.prerender(
            user=self.user,
            context={
                'comment_id': str(comment.pk),
                'task_id': str(self.task.pk),
                'sprint_id': str(self.task.sprint_id),
                'project_id': str(self.project.pk),
                'author': 'Rev',
                'snippet': 'Reviewed #7. The cache-key collapse…',
            },
        )
        self.assertEqual(
            result['title'],
            'Rev commented on Wire billing',
        )
        self.assertIn('cache-key collapse', result['body'])
        self.assertEqual(
            result['action_url'],
            f'https://app.test/{self.project.organization_id}/'
            f'projects/{self.project.pk}/'
            f'sprints/{self.task.sprint_id}/tasks/{self.task.pk}',
        )

    def test_prerender_falls_back_when_comment_vanished(self) -> None:
        # Resilient soft-path: the dispatcher pre-renders synchronously,
        # so a deleted comment between trigger and dispatch must not
        # throw.
        result = TaskCommentPostedNotification.prerender(
            user=self.user,
            context={
                'comment_id': '00000000-0000-0000-0000-000000000000',
                'task_id': str(self.task.pk),
                'sprint_id': str(self.task.sprint_id),
                'project_id': str(self.project.pk),
                'author': 'Rev',
                'snippet': 'Inline preview from the trigger.',
            },
        )
        self.assertIn('Rev', result['title'])
        self.assertIn('Wire billing', result['title'])
        self.assertIn('Inline preview', result['body'])

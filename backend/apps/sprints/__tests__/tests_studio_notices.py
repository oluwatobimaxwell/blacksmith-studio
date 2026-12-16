"""A studio chat telling its developer when it needs them: a question or plan, a reply ended, a review."""

from __future__ import annotations

import json
from unittest import mock

from django.core import mail
from django.test import TestCase, override_settings
from django.utils import timezone

from apps.ai.agent_slugs import AgentSlug
from apps.github.models import PullRequest, ReviewResult, ReviewRound
from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt
from apps.notifications.tasks import deliver_notification
from apps.previews.__tests__._factories import seed_starter_project

from apps.sprints.models import ProjectSession, SessionTicket, TaskRun, TaskRunState, TaskStatus
from apps.sprints.services.chats.chat_review import ChatReview
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.services.chats.studio_notices import StudioNotices
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.utils.enums import ProjectSessionKind, TaskRunKind
from apps.sprints.__tests__.factories import make_sprint, make_task

QUESTION = json.dumps({'questions': [{'question': 'One pull request or one per ticket?', 'options': []}]})


@mock.patch('apps.notifications.tasks.deliver.deliver_notification.delay')
class StudioNoticesTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.session = ProjectSession.objects.create(
            project=self.project, user=self.project.user, kind=ProjectSessionKind.AGENT, agent_slug=AgentSlug.RAVI,
            title='Login page', github_pr_number=12,
        )
        self.run = TaskRun.objects.create(
            session=self.session, kind=TaskRunKind.TURN, agent_slug=AgentSlug.RAVI, state=TaskRunState.RUNNING,
        )

    def receipt(self, event: str) -> NotificationReceipt:
        return NotificationReceipt.objects.get(user=self.project.user, event_kind=event)

    def test_should_tell_the_developer_the_agent_asks(self, _delay) -> None:
        StudioNotices().asking(self.run, QUESTION, is_plan=False, ref='toolu_1')

        receipt = self.receipt(NotificationEvent.STUDIO_CHAT_NEEDS_ANSWER)
        self.assertEqual(receipt.title, 'Login page needs your answer')
        self.assertEqual(receipt.body, 'One pull request or one per ticket?')
        self.assertTrue(receipt.action_url.endswith(f'/projects/{self.project.pk}/studio/{self.session.pk}'))

    def test_should_say_a_plan_waits_on_approval(self, _delay) -> None:
        StudioNotices().asking(self.run, '{"plan": "# Plan"}', is_plan=True, ref='toolu_2')

        self.assertEqual(self.receipt(NotificationEvent.STUDIO_CHAT_NEEDS_ANSWER).title, 'Login page has a plan for you')

    def test_should_tell_once_per_question(self, _delay) -> None:
        StudioNotices().asking(self.run, QUESTION, is_plan=False, ref='toolu_1')
        StudioNotices().asking(self.run, QUESTION, is_plan=False, ref='toolu_1')

        self.assertEqual(NotificationReceipt.objects.filter(event_kind=NotificationEvent.STUDIO_CHAT_NEEDS_ANSWER).count(), 1)

    def test_should_say_a_reply_is_done_with_what_the_agent_said_last(self, _delay) -> None:
        with mock.patch('apps.sprints.services.task_work.run_trail_archive.RunTrailArchive.said', return_value=['Pushed the fix.\nMore.']):
            with self.captureOnCommitCallbacks(execute=True):
                TaskRunService().mark(self.run, TaskRunState.SUCCEEDED)

        receipt = self.receipt(NotificationEvent.STUDIO_CHAT_REPLY_DONE)
        self.assertEqual(receipt.title, 'Login page is done')
        self.assertEqual(receipt.body, 'Pushed the fix. More.')

    def test_should_say_a_reply_stopped_with_its_reason(self, _delay) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(self.run, TaskRunState.FAILED, message='The machine went away.')

        receipt = self.receipt(NotificationEvent.STUDIO_CHAT_STOPPED)
        self.assertEqual((receipt.title, receipt.body), ('Login page stopped', 'The machine went away.'))

    def test_should_not_tell_the_developer_who_stopped_it(self, _delay) -> None:
        with self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(self.run, TaskRunState.CANCELLED)

        self.assertFalse(NotificationReceipt.objects.filter(context__session_id=str(self.session.pk)).exists())

    def test_should_say_what_the_reviewer_decided(self, _delay) -> None:
        task = make_task(make_sprint(self.project), status=TaskStatus.IN_REVIEW)
        task.github_pr_number = 12
        task.save(update_fields=['github_pr_number'])
        SessionTicket.objects.create(session=self.session, task=task, added_by=self.project.user)
        pr = PullRequest.objects.create(project=self.project, session=self.session, pr_number=12, repo_full_name='acme/app')
        ReviewRound.objects.create(
            pull_request=pr, commit_sha='c' * 40, posted_at=timezone.now(), result=ReviewResult.CHANGES_REQUESTED,
            summary_text='One finding.', findings=[],
        )

        with mock.patch.object(TaskRunService, 'queue'):
            ChatReview().tell(task)

        receipt = self.receipt(NotificationEvent.STUDIO_CHAT_REVIEWED)
        self.assertEqual((receipt.title, receipt.body), ('The reviewer asked for changes on #12', 'Login page'))


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
@mock.patch('apps.notifications.tasks.deliver.deliver_notification.delay')
class StudioNoticeEmailTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.session = ProjectSession.objects.create(
            project=self.project, user=self.project.user, kind=ProjectSessionKind.AGENT, agent_slug=AgentSlug.RAVI,
            title='Login page',
        )
        self.run = TaskRun.objects.create(
            session=self.session, kind=TaskRunKind.TURN, agent_slug=AgentSlug.RAVI, state=TaskRunState.RUNNING,
        )
        StudioNotices().asking(self.run, QUESTION, is_plan=False, ref='toolu_1')
        self.receipt = NotificationReceipt.objects.get(event_kind=NotificationEvent.STUDIO_CHAT_NEEDS_ANSWER)
        mail.outbox = []

    def test_should_wait_before_emailing(self, _delay) -> None:
        with mock.patch('apps.notifications.tasks.deliver.deliver_notification.apply_async') as later:
            result = deliver_notification(str(self.receipt.pk))

        self.assertEqual(result['status'], 'email_later')
        self.assertEqual(later.call_args.kwargs['countdown'], 600)
        self.assertEqual(mail.outbox, [])

    def test_should_email_when_still_unread(self, _delay) -> None:
        deliver_notification(str(self.receipt.pk), unread_check=True)

        self.assertEqual(mail.outbox[0].subject, 'Login page needs your answer')
        self.assertIn('the agent stopped to ask you something in the Login page chat', mail.outbox[0].body)
        self.assertIn('One pull request or one per ticket?', mail.outbox[0].body)
        html = mail.outbox[0].alternatives[0][0]
        self.assertIn('/static/brand/agent-mark-animated.gif', html)
        self.assertIn('/static/brand/agent-mark.png', html)
        self.assertIn('Answer in the chat', html)

    def test_should_email_the_review_under_the_reviewers_mark(self, _delay) -> None:
        receipt = NotificationReceipt.objects.create(
            user=self.project.user, event_kind=NotificationEvent.STUDIO_CHAT_REVIEWED, subject_id='r', title='t',
            context={'project_id': str(self.project.pk), 'session_id': str(self.session.pk), 'chat': 'Login page',
                     'pr_number': 12, 'approved': False, 'summary': 'One finding in the form.'},
        )

        deliver_notification(str(receipt.pk), unread_check=True)

        html = mail.outbox[0].alternatives[0][0]
        self.assertIn('/static/brand/reviewer-mark-animated.gif', html)
        self.assertIn('/static/brand/reviewer-mark.png', html)
        self.assertIn('One finding in the form.', html)
        self.assertIn('Changes requested', html)

    def test_should_not_email_while_the_developer_is_in_the_app(self, _delay) -> None:
        with mock.patch('apps.realtime_v2.presence.Presence.is_here', return_value=True):
            result = deliver_notification(str(self.receipt.pk), unread_check=True)

        self.assertEqual(result['status'], 'here')
        self.assertEqual(mail.outbox, [])

    def test_should_not_email_once_the_developer_writes_in_the_chat(self, _delay) -> None:
        with mock.patch.object(TaskRunService, 'queue'):
            ProjectSessionService().send(self.session, author=self.project.user, body='One per ticket')

        result = deliver_notification(str(self.receipt.pk), unread_check=True)

        self.assertEqual(result['status'], 'read')
        self.assertEqual(mail.outbox, [])

    def test_should_never_email_a_finished_reply(self, _delay) -> None:
        with mock.patch('apps.sprints.services.task_work.run_trail_archive.RunTrailArchive.said', return_value=['Done.']):
            with self.captureOnCommitCallbacks(execute=True):
                TaskRunService().mark(self.run, TaskRunState.SUCCEEDED)
        done = NotificationReceipt.objects.get(event_kind=NotificationEvent.STUDIO_CHAT_REPLY_DONE)

        self.assertEqual(deliver_notification(str(done.pk))['status'], 'in_app_only')
        self.assertEqual(mail.outbox, [])

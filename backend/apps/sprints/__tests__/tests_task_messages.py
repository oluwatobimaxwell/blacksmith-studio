"""The developer's chat with a ticket's teammate: a message reaches the
running turn through its inbox, or starts the next turn."""

from __future__ import annotations

from dataclasses import asdict

from unittest import mock

from rest_framework.test import APITestCase

from apps.projects.models import ProjectMembership

from apps.sprints.models import TaskMessage, TaskRun, TaskRunState
from apps.sprints.services import ActorContext, TaskMessageService, TaskMutationError
from apps.sprints.services.__tests__._factories import seed_teammate_task, seed_user
from apps.sprints.services.chats.task_chats import TaskChats
from apps.sprints.services.task_work.run_inbox import RunInbox
from apps.sprints.utils.enums import TaskRunKind

DISPATCH = 'apps.sprints.services.runs.task_run_service.TaskRunService.dispatch'


class TaskMessagesEndpointTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        self.client.force_authenticate(user=self.user)
        self.url = f'/api/tasks/{self.task.id}/messages/'

    def _post(self, body: str = 'Keep it in the router.'):
        with self.captureOnCommitCallbacks(execute=True), mock.patch('apps.realtime_v2.RealtimeBus'), \
                mock.patch(DISPATCH):
            return self.client.post(self.url, {'body': body}, format='json')

    def test_should_post_a_message_and_start_a_turn(self) -> None:
        r = self._post()

        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.data['body'], 'Keep it in the router.')
        self.assertIsNone(r.data['delivered_at'])
        self.assertEqual(TaskRun.objects.get(task=self.task).kind, TaskRunKind.TURN)

    def test_should_list_the_ticket_messages_oldest_first(self) -> None:
        chat = TaskChats.start(self.task, self.user)
        for body in ('first', 'second'):
            TaskMessage.objects.create(task=self.task, chat=chat, author=self.user, body=body)

        r = self.client.get(self.url)

        self.assertEqual([m['body'] for m in r.data], ['first', 'second'])

    def test_should_refuse_an_empty_message(self) -> None:
        self.assertEqual(self._post('   ').status_code, 400)

    def test_should_refuse_a_member_who_neither_owns_nor_manages_it(self) -> None:
        member = seed_user('member@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)
        self.client.force_authenticate(user=member)

        r = self._post()

        self.assertEqual(r.status_code, 403)
        self.assertFalse(TaskMessage.objects.exists())
        self.assertFalse(TaskRun.objects.exists())

    def test_should_say_why_and_save_nothing_when_no_turn_can_start(self) -> None:
        self.project.ai_teammates_enabled = False
        self.project.save()

        r = self._post()

        self.assertEqual(r.status_code, 400)
        self.assertIn('switched off', r.data['detail'])
        self.assertFalse(TaskMessage.objects.exists())


class PostingTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        self.service = TaskMessageService()
        dispatch = mock.patch(DISPATCH)
        dispatch.start()
        self.addCleanup(dispatch.stop)

    def _post(self, body: str = 'continue') -> TaskMessage:
        return self.service.post(actor=ActorContext(user=self.user), task=self.task, body=body)

    def _refused(self, needle: str) -> None:
        with self.assertRaisesMessage(TaskMutationError, needle):
            self._post()
        self.assertFalse(TaskMessage.objects.exists())
        self.assertFalse(TaskRun.objects.exists())

    def test_should_start_a_turn_when_none_is_running(self) -> None:
        self._post()

        run = TaskRun.objects.get(task=self.task)
        self.assertEqual((run.kind, run.state, run.agent_slug), (TaskRunKind.TURN, TaskRunState.QUEUED, 'tunde'))

    def test_should_leave_a_running_turn_to_read_it(self) -> None:
        live = TaskRun.objects.create(task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde', state='running')

        message = self._post()

        self.assertEqual(list(TaskRun.objects.filter(task=self.task)), [live])
        self.assertEqual(list(self.service.waiting_for(live)), [message])

    def test_should_not_let_an_empty_message_through(self) -> None:
        with self.assertRaises(TaskMutationError):
            self._post(' ')

    def test_should_refuse_without_a_teammate(self) -> None:
        self.task.assignee_agent_slug = ''
        self.task.save()

        self._refused('Put a teammate on this ticket')

    def test_should_refuse_without_a_repository(self) -> None:
        self.project.repo_full_name = ''
        self.project.save()

        self._refused('no repository')

    def test_should_refuse_without_an_owner(self) -> None:
        self.task.assignee_user = None
        self.task.save()

        self._refused('Give this ticket an owner')

    def test_should_refuse_on_a_cancelled_ticket(self) -> None:
        self.task.status = 'cancelled'
        self.task.save()

        self._refused('cancelled')

    def test_should_refuse_once_the_pull_request_is_merged(self) -> None:
        from apps.github.models import PullRequest, PullRequestStatus

        self.task.github_pr_number = 8
        self.task.save()
        PullRequest.objects.create(
            project=self.project, task=self.task, pr_number=8, repo_full_name='octo/repo',
            head_branch='feat/x', status=PullRequestStatus.MERGED,
        )

        self._refused('pull request is merged')

    def test_should_deliver_once_and_say_where(self) -> None:
        run = TaskRun.objects.create(task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde', state='running')
        message = self._post()

        with mock.patch.object(TaskMessageService, 'announce') as announce:
            self.service.deliver(str(message.pk), run)
            self.service.deliver(str(message.pk), run)

        message.refresh_from_db()
        self.assertEqual(message.run, run)
        self.assertIsNotNone(message.delivered_at)
        self.assertEqual(announce.call_count, 1)


class RunInboxTests(APITestCase):
    def setUp(self) -> None:
        self.user, _, self.task = seed_teammate_task()
        self.run = TaskRun.objects.create(task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde')
        self.now = [0.0]
        self.inbox = RunInbox(self.run, clock=lambda: self.now[0])

    def _message(self, body: str = 'Keep it in the router.') -> TaskMessage:
        return TaskMessage.objects.create(task=self.task, author=self.user, body=body)

    def test_should_pass_a_message_on_exactly_as_it_was_written(self) -> None:
        message = self._message()

        with mock.patch('services.developer.spend.Spend.afford', return_value=True):
            [waiting] = self.inbox.waiting()

        self.assertEqual((waiting.id, waiting.text, waiting.files), (str(message.pk), message.body, ()))

    def test_should_not_ask_the_database_on_every_event(self) -> None:
        self.inbox.waiting()
        self._message()

        self.assertEqual(self.inbox.waiting(), [])
        self.now[0] = 1.5
        self.assertEqual(len(self.inbox.waiting()), 1)

    def test_should_stop_offering_what_was_delivered(self) -> None:
        message = self._message()

        with mock.patch.object(TaskMessageService, 'announce'):
            self.inbox.delivered(str(message.pk))
        self.now[0] = 5

        self.assertEqual(self.inbox.waiting(), [])

    def test_should_take_the_words_as_said_and_mark_them_read(self) -> None:
        self._message('first')
        self._message('second')

        with mock.patch.object(TaskMessageService, 'announce'):
            taken = self.inbox.take()

        self.assertEqual(taken, ['first', 'second'])
        self.assertFalse(TaskMessage.objects.filter(delivered_at__isnull=True).exists())
        self.assertEqual(set(TaskMessage.objects.values_list('run', flat=True)), {self.run.pk})


class TaskFileChangeEndpointTests(APITestCase):
    def setUp(self) -> None:
        self.user, _, self.task = seed_teammate_task()
        self.client.force_authenticate(user=self.user)
        self.url = f'/api/tasks/{self.task.id}/file-change/'

    def test_should_answer_with_the_file_as_the_branch_has_it(self) -> None:
        from services.developer.github.file_change import FileChange

        found = FileChange(path='a.py', status='added', additions=1, deletions=0, patch='@@ -0,0 +1 @@\n+a')
        with mock.patch('apps.sprints.views.task_file_change.TaskFileChangeService.change', return_value=asdict(found)):
            r = self.client.get(self.url, {'path': 'a.py'})

        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data['status'], 'added')

    def test_should_say_when_the_branch_has_no_such_change(self) -> None:
        with mock.patch('apps.sprints.views.task_file_change.TaskFileChangeService.change', return_value=None):
            r = self.client.get(self.url, {'path': 'a.py'})

        self.assertEqual(r.status_code, 404)

    def test_should_ask_which_file(self) -> None:
        self.assertEqual(self.client.get(self.url).status_code, 400)

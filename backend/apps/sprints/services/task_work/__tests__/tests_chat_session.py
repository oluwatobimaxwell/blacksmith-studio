"""A ticket's chat session: kept open, stopped, ended, and what follows it."""

from __future__ import annotations

from unittest.mock import patch

from django.core.cache import cache
from django.test import TestCase, override_settings

from apps.sprints.models import RunPhase, TaskMessage, TaskRun, TaskRunState
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.chats.task_message_service import TaskMessageService
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.task_work.run_inbox import RunInbox
from apps.sprints.services.task_work.run_signals import RunSignals
from apps.sprints.services.task_work.steps import TurnStep

AFFORD = 'services.developer.spend.Spend.afford'


class _SessionTestCase(TestCase):
    def setUp(self) -> None:
        cache.clear()
        self.user, _, self.task = seed_teammate_task()
        self.actor = ActorContext(user=self.user)

    def _session(self, phase: str = RunPhase.READY) -> TaskRun:
        return TaskRun.objects.create(
            task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde', state=TaskRunState.RUNNING, phase=phase,
        )


class RunInboxTests(_SessionTestCase):
    def test_should_pass_a_message_on_exactly_as_it_was_written(self) -> None:
        run = self._session()
        TaskMessage.objects.create(task=self.task, author=self.user, body='Now add a test.')

        with patch(AFFORD, return_value=True):
            waiting = RunInbox(run).waiting()

        self.assertEqual(waiting[0][1], 'Now add a test.')

    def test_should_hold_a_message_nobody_can_pay_a_reply_to(self) -> None:
        run = self._session()
        TaskMessage.objects.create(task=self.task, author=self.user, body='Now add a test.')

        with patch(AFFORD, return_value=False):
            self.assertEqual(RunInbox(run).waiting(), [])

    def test_should_hear_a_stop_once(self) -> None:
        run = self._session()
        RunSignals(run.pk).interrupt()
        inbox = RunInbox(run)

        self.assertEqual([inbox.take_interrupt(), inbox.take_interrupt()], [True, False])


class InterruptAndEndTests(_SessionTestCase):
    def test_should_stop_the_reply_and_keep_the_session(self) -> None:
        run = self._session(RunPhase.WRITING)

        TaskRunService().interrupt(task=self.task)

        self.assertTrue(RunSignals(run.pk).take_interrupt())
        run.refresh_from_db()
        self.assertEqual(run.state, TaskRunState.RUNNING)

    def test_should_refuse_to_stop_a_reply_when_nothing_is_replying(self) -> None:
        with self.assertRaises(TaskMutationError):
            TaskRunService().interrupt(task=self.task)

    def test_should_ask_a_session_to_end_rather_than_take_its_sandbox(self) -> None:
        run = self._session()

        with patch.object(TaskRunService, 'tear_down') as tear_down, self.captureOnCommitCallbacks(execute=True):
            TaskRunService().stop(actor=self.actor, task=self.task)

        self.assertTrue(RunInbox(run).take_end())
        tear_down.assert_not_called()
        run.refresh_from_db()
        self.assertEqual(run.state, TaskRunState.RUNNING)

    def test_should_take_away_a_session_still_setting_up(self) -> None:
        run = self._session(RunPhase.PREPARING)

        with patch.object(TaskRunService, 'tear_down'), self.captureOnCommitCallbacks(execute=True):
            TaskRunService().stop(actor=self.actor, task=self.task)

        run.refresh_from_db()
        self.assertEqual(run.state, TaskRunState.CANCELLED)


class CreditTests(_SessionTestCase):
    def test_should_refuse_a_message_nobody_can_pay_a_reply_to_and_keep_nothing(self) -> None:
        with patch(AFFORD, return_value=False), self.assertRaisesMessage(TaskMutationError, 'Top up'):
            TaskMessageService().post(actor=self.actor, task=self.task, body='Build it.')

        self.assertFalse(TaskMessage.objects.exists())


class TrackedTests(_SessionTestCase):
    def test_should_write_down_each_push_and_phase_as_the_session_goes(self) -> None:
        run = self._session(RunPhase.WRITING)
        events = iter([
            {'kind': 'phase', 'name': 'ready'},
            {'kind': 'pushed', 'branch': 'feat/atl-7', 'commit_sha': 'a' * 40},
            {'kind': 'text', 'text': 'Done.'},
        ])

        out = list(TurnStep(TaskRunService())._tracked(run, events))

        run.refresh_from_db()
        self.task.refresh_from_db()
        self.assertEqual([event['kind'] for event in out], ['text'])
        self.assertEqual((run.phase, run.commit_sha, run.branch), (RunPhase.READY, 'a' * 40, 'feat/atl-7'))
        self.assertEqual(self.task.github_branch, 'feat/atl-7')


    @override_settings(AGENT_SANDBOXES_ENABLED=True)
    def test_should_follow_the_teammates_edits_and_read_the_sandbox_when_a_reply_ends(self) -> None:
        run = self._session(RunPhase.WRITING)
        events = iter([{'kind': 'file_change', 'id': 't1', 'change': {}}, {'kind': 'phase', 'name': 'ready'}])

        with patch('apps.sandboxes.services.MachineReads.after_edit') as edited, \
                patch('apps.sandboxes.tasks.read_machine.delay') as read:
            out = list(TurnStep(TaskRunService())._tracked(run, events))

        self.assertEqual([event['kind'] for event in out], ['file_change'])
        edited.assert_called_once_with(self.task)
        read.assert_called_once_with(task_id=str(self.task.pk))


class MessagesNothingReadTests(_SessionTestCase):
    def test_should_keep_a_message_sent_as_another_started_the_session(self) -> None:
        live = self._session(RunPhase.PREPARING)

        with patch(AFFORD, return_value=True), patch.object(TaskRunService, 'live_run_for', side_effect=[None, None, live]), \
                patch.object(TaskRunService, 'start', side_effect=TaskMutationError('busy')):
            TaskMessageService().post(actor=self.actor, task=self.task, body='And add a test.')

        self.assertTrue(TaskMessage.objects.filter(body='And add a test.').exists())

    def test_should_start_a_session_for_messages_left_after_a_pull_request_run(self) -> None:
        pr = TaskRun.objects.create(task=self.task, kind=TaskRunKind.PULL_REQUEST, agent_slug='tunde', state=TaskRunState.SUCCEEDED)
        TaskMessage.objects.create(task=self.task, author=self.user, body='Now tidy the tests.')

        with patch.object(TaskRunService, 'dispatch'):
            TaskRunService()._answer_waiting_messages(pr)

        self.assertTrue(TaskRun.objects.filter(task=self.task, kind=TaskRunKind.TURN, state=TaskRunState.QUEUED).exists())

    def test_should_start_nothing_when_every_message_was_read(self) -> None:
        turn = TaskRun.objects.create(task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde', state=TaskRunState.SUCCEEDED)

        with patch.object(TaskRunService, 'dispatch'):
            TaskRunService()._answer_waiting_messages(turn)

        self.assertFalse(TaskRun.objects.filter(state=TaskRunState.QUEUED).exists())


class SentFilesTests(_SessionTestCase):
    """Files sent with a message reach the session as links it can fetch."""

    def _upload(self, name: str = 'shot.png'):
        from types import SimpleNamespace

        return SimpleNamespace(key=f'task_message/p/{name}', name=name, content_type='image/png', size=4)

    def _post(self, body: str, uploads: list) -> TaskMessage:
        with patch(AFFORD, return_value=True), patch.object(TaskRunService, 'start'), \
                patch('apps.uploads.services.UploadAttach.take', return_value=uploads):
            return TaskMessageService().post(actor=self.actor, task=self.task, body=body, upload_ids=['u1'] if uploads else [])

    def test_should_keep_the_files_sent_with_a_message(self) -> None:
        message = self._post('Why does this fail?', [self._upload()])

        self.assertEqual([(a.original_name, a.file.name) for a in message.attachments.all()], [('shot.png', 'task_message/p/shot.png')])

    def test_should_take_a_message_that_is_only_files(self) -> None:
        message = self._post('', [self._upload()])

        self.assertEqual((message.body, message.attachments.count()), ('', 1))

    def test_should_refuse_a_message_with_neither_words_nor_files(self) -> None:
        with self.assertRaisesMessage(TaskMutationError, 'Write something or attach a file'):
            self._post('  ', [])

    @override_settings(CHAT_PICTURE_URL='https://api.example.com')
    def test_should_pass_each_file_to_the_session_by_a_link_and_a_picture_by_its_lasting_one_too(self) -> None:
        run = self._session()
        self._post('See this.', [self._upload()])

        with patch(AFFORD, return_value=True), patch('services.developer.sessions.SessionBucket.configured', return_value=True), \
                patch('services.developer.sessions.SessionBucket.read_url', return_value='https://bucket/shot'):
            [waiting] = RunInbox(run).waiting()

        [sent] = waiting.files
        self.assertEqual((sent.name, sent.url), ('shot.png', 'https://bucket/shot'))
        self.assertTrue(sent.link.startswith('https://api.example.com/chat-pictures/'))

    def test_should_open_a_session_with_the_files_of_the_messages_it_takes(self) -> None:
        run = self._session()
        self._post('Start here.', [self._upload('spec.pdf')])
        inbox = RunInbox(run)

        with patch.object(TaskMessageService, 'announce'), \
                patch('services.developer.sessions.SessionBucket.configured', return_value=True), \
                patch('services.developer.sessions.SessionBucket.read_url', return_value='https://bucket/spec'):
            inbox.take()

        self.assertEqual([file.name for file in inbox.opening_files()], ['spec.pdf'])


class TaskChatUploadTests(_SessionTestCase):
    def test_should_let_the_tickets_owner_upload_for_its_chat(self) -> None:
        from apps.uploads.enums import UploadPurpose
        from apps.uploads.owners import owners

        project_id = owners.project_for(UploadPurpose.TASK_MESSAGE, self.user, str(self.task.pk))

        self.assertEqual(project_id, str(self.task.sprint.project_id))

    def test_should_refuse_someone_who_may_not_chat_on_the_ticket(self) -> None:
        from apps.uploads.enums import UploadPurpose
        from apps.uploads.exceptions import UploadRefused
        from apps.uploads.owners import owners
        from apps.users.models import CustomUser

        stranger = CustomUser.objects.create_user(email='stranger@example.com', password='x')

        with self.assertRaises(UploadRefused):
            owners.project_for(UploadPurpose.TASK_MESSAGE, stranger, str(self.task.pk))


class RebuildTests(_SessionTestCase):
    def test_should_end_a_session_first_and_swap_its_sandbox_once_it_has(self) -> None:
        run = self._session(RunPhase.WRITING)

        with patch.object(TaskRunService, 'rebuild_sandbox') as rebuild, self.captureOnCommitCallbacks(execute=True):
            outcome = TaskRunService().rebuild(actor=self.actor, task=self.task)

        self.assertEqual(outcome, 'ending')
        signals = RunSignals(run.pk)
        self.assertTrue(RunInbox(run).take_end())
        rebuild.assert_not_called()
        self.assertTrue(signals.take_rebuild())
        self.assertFalse(signals.take_rebuild())

    def test_should_start_a_fresh_sandbox_now_with_no_session_going(self) -> None:
        with patch.object(TaskRunService, 'rebuild_sandbox') as rebuild, self.captureOnCommitCallbacks(execute=True):
            outcome = TaskRunService().rebuild(actor=self.actor, task=self.task)

        self.assertEqual(outcome, 'starting')
        rebuild.assert_called_once_with(self.task)

    def test_should_take_away_a_session_still_setting_up_and_start_a_fresh_sandbox(self) -> None:
        run = self._session(RunPhase.PREPARING)

        with patch.object(TaskRunService, 'rebuild_sandbox') as rebuild, \
                patch.object(TaskRunService, 'tear_down') as tear_down, self.captureOnCommitCallbacks(execute=True):
            outcome = TaskRunService().rebuild(actor=self.actor, task=self.task)

        self.assertEqual(outcome, 'starting')
        run.refresh_from_db()
        self.assertEqual(run.state, TaskRunState.CANCELLED)
        rebuild.assert_called_once_with(self.task)
        tear_down.assert_not_called()

    def test_should_answer_the_owner_from_the_api(self) -> None:
        from rest_framework.test import APIClient

        client = APIClient()
        client.force_authenticate(user=self.user)
        with patch.object(TaskRunService, 'rebuild_sandbox'), self.captureOnCommitCallbacks(execute=True):
            response = client.post(f'/api/tasks/{self.task.pk}/sandbox/rebuild/')

        self.assertEqual((response.status_code, response.data), (200, {'outcome': 'starting'}))


class RebuildJobTests(_SessionTestCase):
    def test_should_take_the_old_sandbox_away_before_starting_the_fresh_one(self) -> None:
        from django.test import override_settings

        from apps.sandboxes import tasks as sandbox_tasks
        from apps.sandboxes.services import SandboxService

        order: list[str] = []
        with override_settings(AGENT_SANDBOXES_ENABLED=True), \
                patch.object(sandbox_tasks, 'discard_task_sandboxes', side_effect=lambda **_: order.append('discard') or {'discarded': 1}), \
                patch.object(SandboxService, 'request', side_effect=lambda **_: order.append('start') or type('Row', (), {'pk': 'sb-1'})()):
            result = sandbox_tasks.rebuild_task_sandbox(task_id=str(self.task.pk))

        self.assertEqual(order, ['discard', 'start'])
        self.assertEqual(result, {'ok': True, 'discarded': 1, 'sandbox': 'sb-1'})

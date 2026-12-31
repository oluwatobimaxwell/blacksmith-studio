"""A file edited in the studio, saved into the ticket's running sandbox."""

from __future__ import annotations

import hashlib
from unittest.mock import patch

from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

from apps.sandboxes.__tests__._factories import project_owner, seed_task, seed_user
from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services import FileSaves, SandboxCode, SandboxService
from services.developer.container import FileSave

SHA = 'a' * 64


class FakeBox:
    def __init__(self, result: FileSave) -> None:
        self.result = result
        self.saved: list[tuple[str, bytes, str]] = []

    def save_file(self, path: str, data: bytes, *, opened_sha: str, root: str = '') -> FileSave:
        self.saved.append((path, data, opened_sha))
        return self.result


class FileSavesTests(TestCase):
    def setUp(self) -> None:
        cache.clear()
        self.task = seed_task()
        Sandbox.objects.create(
            project=self.task.sprint.project, task=self.task, state=SandboxState.READY,
            container_id='c1', endpoint='http://bsx:8766',
        )
        sent = patch('apps.realtime_v2.RealtimeBus.task_live')
        self.sent = sent.start()
        self.addCleanup(sent.stop)
        read = patch.object(SandboxCode, 'read')
        self.read = read.start()
        self.addCleanup(read.stop)
        saved = patch.object(SandboxCode, 'saved')
        self.saved = saved.start()
        self.addCleanup(saved.stop)

    def _save(self, box: FakeBox) -> str:
        with patch.object(SandboxService, 'attach', return_value=box):
            return FileSaves().save(self.task, save_id='s1', path='src/a.py', content='a = 2\n', opened_sha=SHA, requester=project_owner(self.task))

    def _sent(self) -> dict:
        return self.sent.publish.call_args.kwargs

    def test_should_write_an_image_s_bytes(self) -> None:
        box = FakeBox(FileSave('saved'))

        with patch.object(SandboxService, 'attach', return_value=box):
            FileSaves().save(
                self.task, save_id='s1', path='src/icon.png', content='iVBORw0K', opened_sha='',
                requester=project_owner(self.task), encoding='base64',
            )

        self.assertEqual(box.saved, [('src/icon.png', b'\x89PNG\r\n', '')])

    def test_should_write_the_file_and_bring_only_it_up_to_date(self) -> None:
        box = FakeBox(FileSave('saved'))

        self.assertEqual(self._save(box), 'saved')

        self.assertEqual(box.saved, [('src/a.py', b'a = 2\n', SHA)])
        self.assertEqual(self._sent()['outcome'], 'saved')
        self.assertEqual(self._sent()['save_id'], 's1')
        self.assertEqual(self._sent()['sha'], hashlib.sha256(b'a = 2\n').hexdigest())
        self.saved.assert_called_once_with(self.task, box, 'src/a.py', b'a = 2\n')
        self.read.assert_not_called()

    def test_should_name_the_sandbox_copy_when_it_moved_on_without_sending_it(self) -> None:
        self._save(FakeBox(FileSave('changed', theirs_sha='b' * 64)))

        self.assertEqual(self._sent()['outcome'], 'changed')
        self.assertEqual(self._sent()['theirs_sha'], 'b' * 64)
        self.assertNotIn('theirs', self._sent())
        self.read.assert_called_once_with(self.task)

    def test_should_refuse_once_whoever_asked_may_no_longer_decide_on_the_ticket(self) -> None:
        from apps.organizations.__tests__.factories import make_user

        box = FakeBox(FileSave('saved'))
        with patch.object(SandboxService, 'attach', return_value=box):
            outcome = FileSaves().save(
                self.task, save_id='s1', path='src/a.py', content='x', opened_sha=SHA, requester=make_user('left@example.com')
            )

        self.assertEqual(outcome, 'refused')
        self.assertEqual(self._sent()['outcome'], 'refused')

    def test_should_say_so_when_no_machine_is_running(self) -> None:
        Sandbox.objects.update(state=SandboxState.FINISHED)

        self.assertEqual(self._save(FakeBox(FileSave('saved'))), 'no_machine')

        self.assertEqual(self._sent()['outcome'], 'no_machine')

    def test_should_say_it_failed_when_the_sandbox_cannot_be_reached(self) -> None:
        with patch.object(SandboxService, 'attach', side_effect=RuntimeError('gone')):
            outcome = FileSaves().save(self.task, save_id='s1', path='src/a.py', content='x', opened_sha=SHA, requester=project_owner(self.task))

        self.assertEqual(outcome, 'failed')
        self.assertEqual(self._sent()['outcome'], 'failed')


class SaveBranchFileEndpointTests(TestCase):
    def setUp(self) -> None:
        cache.clear()
        self.task = seed_task()
        self.client = APIClient()
        self.client.force_authenticate(self.task.sprint.project.user)
        self.machine = Sandbox.objects.create(
            project=self.task.sprint.project, task=self.task, state=SandboxState.READY,
            container_id='c1', endpoint='http://bsx:8766',
        )
        self.url = f'/api/tasks/{self.task.pk}/branch/file/save/'
        self.body = {'path': 'src/a.py', 'content': 'a = 2\n', 'opened_sha': SHA}

    def test_should_queue_a_save_for_the_owner(self) -> None:
        with patch('apps.sandboxes.tasks.save_file.apply_async') as save:
            answer = self.client.post(self.url, self.body, format='json')

        self.assertEqual(answer.status_code, 202)
        kwargs = save.call_args.kwargs['kwargs']
        self.assertGreater(save.call_args.kwargs['expires'], 0)
        self.assertEqual(kwargs['save_id'], answer.json()['save_id'])
        self.assertEqual(kwargs['path'], 'src/a.py')
        self.assertEqual(kwargs['content'], 'a = 2\n')
        self.assertEqual(kwargs['task_id'], str(self.task.pk))
        self.assertTrue(kwargs['user_id'])

    def test_should_queue_an_image_added_as_base64(self) -> None:
        body = {'path': 'ui/icon.png', 'content': 'iVBORw0K', 'encoding': 'base64', 'opened_sha': ''}

        with patch('apps.sandboxes.tasks.save_file.apply_async') as save:
            answer = self.client.post(self.url, body, format='json')

        self.assertEqual(answer.status_code, 202, answer.content)
        kwargs = save.call_args.kwargs['kwargs']
        self.assertEqual((kwargs['encoding'], kwargs['opened_sha']), ('base64', ''))

    def test_should_refuse_content_that_is_not_base64(self) -> None:
        with patch('apps.sandboxes.tasks.save_file.apply_async') as save:
            answer = self.client.post(self.url, {**self.body, 'encoding': 'base64', 'content': 'not base64!'}, format='json')

        self.assertEqual(answer.status_code, 400)
        save.assert_not_called()

    def test_should_refuse_without_a_running_machine(self) -> None:
        self.machine.state = SandboxState.FINISHED
        self.machine.save(update_fields=['state'])

        with patch('apps.sandboxes.tasks.save_file.apply_async') as save:
            answer = self.client.post(self.url, self.body, format='json')

        self.assertEqual(answer.status_code, 400)
        save.assert_not_called()

    def test_should_refuse_a_path_out_of_the_repository(self) -> None:
        with patch('apps.sandboxes.tasks.save_file.apply_async') as save:
            answer = self.client.post(self.url, {**self.body, 'path': 'src/../../etc/passwd'}, format='json')

        self.assertEqual(answer.status_code, 400)
        save.assert_not_called()

    def test_should_refuse_a_hidden_path(self) -> None:
        with patch('apps.sandboxes.tasks.save_file.apply_async') as save:
            answer = self.client.post(self.url, {**self.body, 'path': '.git/config'}, format='json')

        self.assertEqual(answer.status_code, 400)
        save.assert_not_called()

    def test_should_refuse_someone_who_neither_owns_nor_manages_it(self) -> None:
        self.client.force_authenticate(seed_user('someone@example.com'))

        with patch('apps.sandboxes.tasks.save_file.apply_async') as save:
            answer = self.client.post(self.url, self.body, format='json')

        self.assertIn(answer.status_code, (403, 404))
        save.assert_not_called()

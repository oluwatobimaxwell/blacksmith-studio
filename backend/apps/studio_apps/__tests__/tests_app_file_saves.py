"""A file of a Studio app edited by hand in a chat's Code tab: written into the app's folder in the chat's sandbox and
saved as the app's newest, answered on the chat's channel as a repository file's save is."""

from __future__ import annotations

from unittest.mock import patch

from apps.organizations.__tests__.factories import make_user
from apps.projects.models import ProjectMembership
from apps.sandboxes.enums import SandboxState
from apps.sandboxes.services import FileSaves
from apps.studio_apps.__tests__.tests_app_builds import _AppChatTestCase, _Box
from apps.studio_apps.models import AppSource

SHA = 'a' * 64


class AppFileSaveTests(_AppChatTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.box = _Box(self.bucket)
        attach = patch('apps.sandboxes.services.sandbox_service.SandboxService.attach', return_value=self.box)
        attach.start()
        self.addCleanup(attach.stop)
        send = patch('apps.sandboxes.services.file_saves.FileSaves._send')
        self.sent = send.start()
        self.addCleanup(send.stop)

    def _chat(self, user, *, app=None, state: str = SandboxState.READY):
        session = super()._chat(user, app=app, state=state)
        session.sandboxes.update(endpoint='http://bsx-1:8000')
        return session

    def _post(self, session, app_id, path='ui/index.html'):
        with patch('apps.sandboxes.tasks.save_file.apply_async') as queued:
            response = self.client.post(
                f'/api/project-sessions/{session.pk}/branch/file/save/',
                {'path': path, 'content': '<p>hi</p>', 'opened_sha': SHA, 'app': str(app_id)},
                format='json',
            )
        return response, queued

    def test_should_queue_a_save_of_an_app_the_chat_works_on(self) -> None:
        session = self._chat(self.admin, app=self.app)

        response, queued = self._post(session, self.app.pk)

        self.assertEqual(response.status_code, 202, response.content)
        self.assertEqual(queued.call_args.kwargs['kwargs']['app_id'], str(self.app.pk))

    def test_should_refuse_a_save_of_an_app_the_chat_does_not_work_on(self) -> None:
        session = self._chat(self.admin)

        response, queued = self._post(session, self.app.pk)

        self.assertEqual(response.status_code, 400)
        queued.assert_not_called()

    def test_should_refuse_a_save_from_someone_who_cannot_change_the_app(self) -> None:
        member = make_user('builder@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)
        session = self._chat(member, app=self.app)
        self.client.force_authenticate(member)

        response, queued = self._post(session, self.app.pk)

        self.assertEqual(response.status_code, 400)
        self.assertIn('owners and admins', str(response.data))
        queued.assert_not_called()

    def test_should_refuse_a_save_with_no_machine_running(self) -> None:
        session = self._chat(self.admin, app=self.app, state=SandboxState.SUSPENDED)

        response, _ = self._post(session, self.app.pk)

        self.assertEqual(response.status_code, 400)

    def test_should_write_the_file_into_the_apps_folder_and_save_the_app(self) -> None:
        session = self._chat(self.admin, app=self.app)

        outcome = FileSaves().save(
            session, save_id='s1', path='ui/index.html', content='<p>hi</p>', opened_sha=SHA, app=self.app
        )

        self.assertEqual(outcome, 'saved')
        root, path, data = self.box.written[0]
        self.assertTrue(root.endswith('/acme.roadmap'))
        self.assertEqual((path, data), ('ui/index.html', b'<p>hi</p>'))
        self.assertEqual(AppSource.objects.filter(app=self.app).count(), 1)
        self.assertEqual(self.sent.call_args.args[1:4], ('s1', 'ui/index.html', 'saved'))
        self.assertTrue(self.sent.call_args.kwargs['sha'])

    def test_should_answer_failed_and_keep_the_change_when_the_app_cannot_be_saved(self) -> None:
        session = self._chat(self.admin, app=self.app)
        self.box.unsettled = True
        self.box.marks[self.box_folder()] = ('none', 'base')

        outcome = FileSaves().save(session, save_id='s1', path='a.txt', content='x', opened_sha=SHA, app=self.app)

        self.assertEqual(outcome, 'failed')
        self.assertTrue(session.sandboxes.get().holds_unsaved_apps)

    def box_folder(self):
        from services.developer.container import AgentSandbox

        return AgentSandbox.app_folder(self.app.key)

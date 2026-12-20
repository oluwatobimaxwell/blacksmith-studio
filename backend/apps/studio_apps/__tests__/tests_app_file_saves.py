"""A file of a Studio app edited by hand in a chat's Code tab: written into the app's folder in the chat's sandbox and
saved as the app's newest, answered on the chat's channel as a repository file's save is."""

from __future__ import annotations

from unittest.mock import patch

from apps.organizations.__tests__.factories import make_user
from apps.projects.models import ProjectMembership
from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import SandboxOperation
from apps.sandboxes.services import FileSaves
from apps.sandboxes.services.sandbox_service import SandboxService
from apps.studio_apps.__tests__.tests_app_builds import _AppChatTestCase, _Box
from apps.studio_apps.builds import AppBuilds
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import AppSource
from services.developer.container.file_save import FileSave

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
        current = patch('apps.sandboxes.services.sandbox_service.SandboxService._is_outdated', return_value=False)
        current.start()
        self.addCleanup(current.stop)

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
            session,
            save_id='s1',
            path='ui/index.html',
            content='<p>hi</p>',
            opened_sha=SHA,
            requester=self.admin,
            app=self.app,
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

        outcome = FileSaves().save(
            session, save_id='s1', path='a.txt', content='x', opened_sha=SHA, requester=self.admin, app=self.app
        )

        self.assertEqual(outcome, 'failed')
        self.assertTrue(session.sandboxes.get().holds_unsaved_apps)

    def test_should_refuse_a_queued_save_once_the_app_was_taken_off_the_chat(self) -> None:
        session = self._chat(self.admin, app=self.app)
        AppBuilds.remove(session, self.app.pk)

        outcome = self._save(session)

        self.assertEqual(outcome, 'refused')
        self.assertEqual(self.box.written, [])
        self.assertFalse(SandboxOperation.objects.exists())

    def test_should_hold_the_sandbox_until_the_outcome_is_sent_so_the_app_cannot_be_taken_off_meanwhile(self) -> None:
        session = self._chat(self.admin, app=self.app)
        refused = []

        def remove() -> None:
            try:
                AppBuilds.remove(session, self.app.pk)
            except AppRefused as exc:
                refused.append(str(exc))

        self.box.while_writing = remove
        self.sent.side_effect = lambda *args, **kwargs: refused.append(
            SandboxOperation.objects.filter(ended_at__isnull=True).count()
        )

        outcome = self._save(session)

        self.assertEqual(outcome, 'saved')
        self.assertIn('working right now', refused[0])
        self.assertEqual(refused[1], 1)
        self.assertTrue(session.apps.filter(pk=self.app.pk).exists())
        self.assertFalse(SandboxOperation.objects.filter(ended_at__isnull=True).exists())

    def test_should_keep_the_unsaved_flag_while_another_app_of_the_chat_is_still_unsaved(self) -> None:
        other = self._publish_other()
        session = self._chat(self.admin, app=self.app)
        session.apps.add(other)
        session.sandboxes.update(holds_unsaved_apps=True)
        self.box.marks[self.box_folder(other)] = ('none', 'base')
        self.box.failing.add(self.box_folder(other))

        outcome = self._save(session)

        self.assertEqual(outcome, 'saved')
        self.assertEqual(AppSource.objects.filter(app=self.app).count(), 1)
        self.assertTrue(session.sandboxes.get().holds_unsaved_apps)

    def test_should_save_the_machines_copy_when_it_moved_on_so_the_conflict_can_be_shown(self) -> None:
        session = self._chat(self.admin, app=self.app)
        self.box.marks[self.box_folder()] = ('none', 'base')
        self.box.head = 'agent'
        self.box.answer = FileSave('changed', theirs_sha='b' * 64)

        outcome = self._save(session)

        self.assertEqual(outcome, 'changed')
        self.assertEqual(AppSource.objects.filter(app=self.app).count(), 1)
        self.assertEqual(self.sent.call_args.kwargs['theirs_sha'], 'b' * 64)

    def test_should_refuse_a_save_asked_by_someone_who_can_no_longer_change_the_app(self) -> None:
        member = make_user('manager@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)
        session = self._chat(self.admin, app=self.app)

        outcome = FileSaves().save(
            session, save_id='s1', path='ui/index.html', content='x', opened_sha=SHA, requester=member, app=self.app
        )

        self.assertEqual(outcome, 'refused')
        self.assertEqual(self.box.written, [])
        self.assertFalse(SandboxOperation.objects.filter(ended_at__isnull=True).exists())

    def test_should_answer_failed_and_write_nothing_while_another_save_of_the_app_outlasts_the_wait(self) -> None:
        session = self._chat(self.admin, app=self.app)

        with (
            patch('apps.studio_apps.builds.app_folder_lock.WAIT_SECONDS', 0),
            patch('apps.studio_apps.builds.app_folder_lock.AppFolderLock.acquire', return_value=False),
        ):
            outcome = self._save(session)

        self.assertEqual(outcome, 'failed')
        self.assertEqual(self.box.written, [])
        self.assertFalse(SandboxOperation.objects.filter(ended_at__isnull=True).exists())

    def test_should_pack_each_save_on_its_own_and_drop_it_once_sent(self) -> None:
        session = self._chat(self.admin, app=self.app)
        self.box.marks[self.box_folder()] = ('none', 'base')

        self._save(session)
        self._save(session)

        self.assertEqual(len(set(self.box.packed)), len(self.box.packed))
        self.assertEqual(sorted(self.box.dropped), sorted(self.box.packed))

    def test_should_let_go_of_the_apps_folder_before_saving_the_chats_other_apps(self) -> None:
        other = self._publish_other()
        session = self._chat(self.admin, app=self.app)
        session.apps.add(other)
        held: set[str] = set()
        seen: list[set[str]] = []
        save_apps = SandboxService.save_apps

        def acquire(lock) -> bool:
            if lock.key in held:
                return False
            held.add(lock.key)
            return True

        def every_app(service, record, box, *, saved=None):
            if saved is None:
                seen.append(set(held))
            return save_apps(service, record, box, saved=saved)

        with (
            patch('apps.studio_apps.builds.app_folder_lock.WAIT_SECONDS', 0),
            patch('apps.studio_apps.builds.app_folder_lock.AppFolderLock.acquire', acquire),
            patch('apps.studio_apps.builds.app_folder_lock.AppFolderLock.release', lambda lock: held.discard(lock.key)),
            patch.object(SandboxService, 'save_apps', every_app),
        ):
            outcome = self._save(session)

        self.assertEqual(outcome, 'saved')
        self.assertEqual(seen, [set()])
        self.assertEqual(held, set())

    def _save(self, session) -> str:
        return FileSaves().save(
            session,
            save_id='s1',
            path='ui/index.html',
            content='<p>hi</p>',
            opened_sha=SHA,
            requester=self.admin,
            app=self.app,
        )

    def box_folder(self, app=None):
        from services.developer.container import AgentSandbox

        return AgentSandbox.app_folder((app or self.app).key)

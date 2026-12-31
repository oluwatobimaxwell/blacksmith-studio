"""`blacksmith-apps dev` run by Studio in a code chat's sandbox for each app it works on: signed in with a key Studio
holds for the chat, which opens a dev connection for the chat's apps and nothing else, and goes with the chat."""

from __future__ import annotations

from unittest.mock import patch

from django.conf import settings
from rest_framework.test import APIClient

from apps.organizations.__tests__.factories import make_manager, make_user
from apps.organizations.enums import ManagerRole
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.studio_apps.__tests__._bundles import manifest
from apps.studio_apps.__tests__.tests_app_builds import _AppChatTestCase, _Box
from apps.studio_apps.builds import AppBuilds
from apps.studio_apps.builds.chat_dev_keys import ChatDevKeys
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import AppBackend, BackendState, DeveloperKey
from apps.studio_apps.serializers.outside_app import OutsideAppSerializer
from apps.studio_apps.services.app_dev_installs import AppDevInstalls
from apps.studio_apps.services.developer_keys import DeveloperKeys
from apps.studio_apps.tasks import start_app_dev, stop_app_dev
from services.developer.container import AgentSandbox

FILES = ['ui/index.html']


class AppDevInChatsTests(_AppChatTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.box = _Box(self.bucket)

    def test_should_start_dev_for_each_app_brought_in_signed_in_with_a_new_key_for_the_chat(self) -> None:
        session = self._chat(self.admin, app=self.app)

        self._work(session).ready(self.box, say=lambda line: None)

        folder, url, workspace_id, key = self.box.devs[0]
        self.assertEqual(folder, AgentSandbox.app_folder(self.app.key))
        self.assertEqual(url, settings.APPS_DEV_STUDIO_URL)
        self.assertEqual(workspace_id, str(self.workspace.pk))
        self.assertEqual(DeveloperKeys().of(key).session, session)

    def test_should_start_dev_again_after_a_reply_for_an_app_whose_dev_stopped(self) -> None:
        session = self._chat(self.admin, app=self.app)
        work = self._work(session)
        work.ready(self.box, say=lambda line: None)

        work.save(self.box, say=lambda line: None)

        self.assertEqual([each[0] for each in self.box.devs], [AgentSandbox.app_folder(self.app.key)] * 2)

    def test_should_sign_dev_in_with_the_key_the_box_keeps(self) -> None:
        session = self._chat(self.admin, app=self.app)
        self.box.dev_key = 'kept'

        self._work(session).ready(self.box, say=lambda line: None)

        self.assertEqual(self.box.devs[0][3], '')
        self.assertFalse(DeveloperKey.objects.filter(session=session).exists())

    def test_should_start_no_dev_for_a_chat_on_no_apps(self) -> None:
        session = self._chat(self.admin)

        self._work(session).ready(self.box, say=lambda line: None)

        self.assertEqual(self.box.devs, [])
        self.assertFalse(DeveloperKey.objects.filter(session=session).exists())

    def test_should_connect_the_chats_dev_for_an_app_it_works_on_and_note_the_chat(self) -> None:
        session = self._chat(self.admin, app=self.app)

        connection = AppDevInstalls().connect(self._chat_key(session), 'cli-1', manifest(), FILES, {})

        self.assertEqual(connection.installation.app.dev_chat, session)
        development = OutsideAppSerializer(connection.installation.version).data['development']
        self.assertEqual((development['in_chat'], development['chat']), (True, None))

    def test_should_tell_the_chats_owner_the_chat_is_theirs(self) -> None:
        session = self._chat(self.admin, app=self.app)
        AppDevInstalls().connect(self._chat_key(session), 'cli-1', manifest(), FILES, {})

        development = self._development()

        self.assertEqual(development['chat'], {'id': str(session.pk), 'project': str(self.project.pk)})
        self.assertEqual(development['source_app'], str(self.app.pk))

    def test_should_tell_a_teammate_only_that_it_ran_in_a_chat(self) -> None:
        session = self._chat(self.admin, app=self.app)
        AppDevInstalls().connect(self._chat_key(session), 'cli-1', manifest(), FILES, {})
        teammate = make_user('teammate@example.com')
        make_manager(self.workspace, user=teammate, role=ManagerRole.ADMIN)
        self.client.force_authenticate(teammate)

        development = self._development()

        self.assertEqual((development['in_chat'], development['chat'], development['source_app']), (True, None, None))

    def test_should_bring_an_app_added_to_an_awake_chat_in_and_start_its_dev_at_once(self) -> None:
        session = self._chat(self.admin)
        machine = self._up(session)

        with patch('apps.studio_apps.tasks.start_app_dev.delay') as start, self.captureOnCommitCallbacks(execute=True):
            AppBuilds.add(session, self.admin, self.app.pk)
        with patch('apps.sandboxes.services.sandbox_service.SandboxService.attach', return_value=self.box):
            start_app_dev(session_id=str(session.pk), app_id=str(self.app.pk), sandbox_id=str(machine.pk))

        start.assert_called_once_with(session_id=str(session.pk), app_id=str(self.app.pk), sandbox_id=str(machine.pk))
        self.assertEqual([each[0] for each in self.box.devs], [AgentSandbox.app_folder(self.app.key)])

    def test_should_wait_for_the_next_message_to_start_dev_in_a_chat_that_is_asleep(self) -> None:
        session = self._chat(self.admin)

        with patch('apps.studio_apps.tasks.start_app_dev.delay') as start, self.captureOnCommitCallbacks(execute=True):
            AppBuilds.add(session, self.admin, self.app.pk)

        start.assert_not_called()

    def test_should_say_whether_an_app_added_over_the_api_starts_its_dev_now(self) -> None:
        asleep = self._chat(self.admin)
        awake = self._chat(self.admin)
        self._up(awake)
        self.client.force_authenticate(self.admin)

        with patch('apps.studio_apps.tasks.start_app_dev.delay'):
            started = [
                self.client.post(f'/api/project-sessions/{each.pk}/apps/', {'app': str(self.app.pk)}).data['dev_started']
                for each in (asleep, awake)
            ]

        self.assertEqual(started, [False, True])

    def test_should_note_no_chat_once_a_computer_connects(self) -> None:
        session = self._chat(self.admin, app=self.app)
        AppDevInstalls().connect(self._chat_key(session), 'cli-1', manifest(), FILES, {})
        laptop, _ = DeveloperKeys().issue(user=self.admin, organization=self.workspace, name='ada-laptop')

        connection = AppDevInstalls().connect(laptop, 'cli-2', manifest(), FILES, {})

        self.assertIsNone(connection.installation.app.dev_chat)

    def test_should_refuse_the_chats_key_for_an_app_it_does_not_work_on(self) -> None:
        session = self._chat(self.admin)

        with self.assertRaisesMessage(AppRefused, 'no longer works on acme.roadmap'):
            AppDevInstalls().connect(self._chat_key(session), 'cli-1', manifest(), FILES, {})

    def test_should_leave_no_key_of_the_persons_own_when_making_the_chats_fails(self) -> None:
        session = self._chat(self.admin, app=self.app)
        before = ChatDevKeys.issue(session)

        with patch.object(DeveloperKey, 'new_key', side_effect=RuntimeError), self.assertRaises(RuntimeError):
            ChatDevKeys.issue(session)

        self.assertIsNotNone(DeveloperKeys().of(before))
        self.assertFalse(DeveloperKey.objects.filter(user=self.admin, session__isnull=True).exists())

    def test_should_close_the_chats_connection_once_the_chat_no_longer_works_on_the_app(self) -> None:
        session = self._chat(self.admin, app=self.app)
        AppDevInstalls().connect(self._chat_key(session), 'cli-1', manifest(), FILES, {})

        with patch('apps.studio_apps.tunnel.dev_tunnel.DevTunnel.revoke') as revoke:
            self._remove(session)

        revoke.assert_called_once_with('cli-1', 'This chat no longer works on acme.roadmap.')
        self.assertEqual(AppBackend.objects.get(endpoint='cli-1').state, BackendState.STOPPED)

    def test_should_leave_a_computers_connection_that_took_over_open(self) -> None:
        session = self._chat(self.admin, app=self.app)
        AppDevInstalls().connect(self._chat_key(session), 'cli-1', manifest(), FILES, {})
        laptop, _ = DeveloperKeys().issue(user=self.admin, organization=self.workspace, name='ada-laptop')
        AppDevInstalls().connect(laptop, 'cli-2', manifest(), FILES, {})

        with patch('apps.studio_apps.tunnel.dev_tunnel.DevTunnel.revoke') as revoke:
            self._remove(session)

        revoke.assert_not_called()
        self.assertEqual(AppBackend.objects.get(endpoint='cli-2').state, BackendState.RUNNING)

    def test_should_close_the_chats_connections_when_the_chat_is_deleted(self) -> None:
        session = self._chat(self.admin, app=self.app)
        AppDevInstalls().connect(self._chat_key(session), 'cli-1', manifest(), FILES, {})

        with (
            patch('apps.studio_apps.tunnel.dev_tunnel.DevTunnel.revoke') as revoke,
            patch('apps.sandboxes.tasks.discard_task_sandboxes.delay'),
            self.captureOnCommitCallbacks(execute=True),
        ):
            ProjectSessionService().delete(session)

        revoke.assert_called_once_with('cli-1', 'This chat was deleted.')

    def test_should_refuse_the_chats_connection_on_renewal_once_it_no_longer_works_on_the_app(self) -> None:
        session = self._chat(self.admin, app=self.app)
        AppDevInstalls().connect(self._chat_key(session), 'cli-1', manifest(), FILES, {})
        self.assertEqual(AppDevInstalls.renewed('cli-1'), '')

        session.apps.remove(self.app)

        self.assertEqual(AppDevInstalls.renewed('cli-1'), 'This chat no longer works on acme.roadmap.')
        self.assertEqual(AppBackend.objects.get(endpoint='cli-1').state, BackendState.STOPPED)

    def test_should_refuse_a_renewal_once_the_chats_owner_no_longer_manages_the_workspaces_apps(self) -> None:
        session = self._chat(self.admin, app=self.app)
        AppDevInstalls().connect(self._chat_key(session), 'cli-1', manifest(), FILES, {})

        self.workspace.managers.filter(user=self.admin).delete()

        self.assertIn('can no longer manage apps', AppDevInstalls.renewed('cli-1'))
        self.assertEqual(AppBackend.objects.get(endpoint='cli-1').state, BackendState.STOPPED)

    def test_should_refuse_a_renewal_once_the_chats_owner_is_deactivated(self) -> None:
        session = self._chat(self.admin, app=self.app)
        AppDevInstalls().connect(self._chat_key(session), 'cli-1', manifest(), FILES, {})

        self.admin.is_active = False
        self.admin.save(update_fields=['is_active'])

        self.assertIn('can no longer manage apps', AppDevInstalls.renewed('cli-1'))

    def test_should_stop_the_install_and_queue_the_sandbox_stop_when_the_close_notice_fails(self) -> None:
        session = self._chat(self.admin, app=self.app)
        machine = self._up(session)
        AppDevInstalls().connect(self._chat_key(session), 'cli-1', manifest(), FILES, {})

        with patch('apps.studio_apps.tunnel.dev_tunnel.DevTunnel.revoke', side_effect=RuntimeError('no layer')):
            stop = self._remove(session)

        self.assertEqual(AppBackend.objects.get(endpoint='cli-1').state, BackendState.STOPPED)
        stop.assert_called_once_with(session_id=str(session.pk), app_id=str(self.app.pk), sandbox_id=str(machine.pk))

    def test_should_close_the_chats_connection_when_queueing_the_sandbox_stop_fails(self) -> None:
        session = self._chat(self.admin, app=self.app)
        self._up(session)
        AppDevInstalls().connect(self._chat_key(session), 'cli-1', manifest(), FILES, {})

        with (
            patch('apps.studio_apps.tasks.stop_app_dev.delay', side_effect=RuntimeError('no broker')),
            patch('apps.studio_apps.tunnel.dev_tunnel.DevTunnel.revoke') as revoke,
            self.captureOnCommitCallbacks(execute=True),
        ):
            AppBuilds.remove(session, self.app.pk)

        self.assertEqual(AppBackend.objects.get(endpoint='cli-1').state, BackendState.STOPPED)
        revoke.assert_called_once()

    def test_should_revoke_the_chats_key_when_the_chat_is_deleted(self) -> None:
        session = self._chat(self.admin, app=self.app)
        shown = ChatDevKeys.issue(session)

        ProjectSessionService().delete(session)

        self.assertIsNone(DeveloperKeys().of(shown))

    def test_should_refuse_the_chats_key_anywhere_but_the_dev_connection(self) -> None:
        session = self._chat(self.admin, app=self.app)
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION=f'DeveloperKey {ChatDevKeys.issue(session)}')

        response = client.get('/api/apps/developer/me/')

        self.assertEqual(response.status_code, 401)

    def test_should_leave_the_chats_key_out_of_the_persons_keys(self) -> None:
        session = self._chat(self.admin, app=self.app)
        ChatDevKeys.issue(session)
        DeveloperKeys().issue(user=self.admin, organization=self.workspace, name='ada-laptop')

        names = [key.name for key in DeveloperKeys().of_user(self.admin)]

        self.assertEqual(names, ['ada-laptop'])

    def test_should_stop_the_apps_dev_in_the_sandbox_it_ran_in_once_the_chat_no_longer_works_on_it(self) -> None:
        session = self._chat(self.admin, app=self.app)
        machine = self._up(session)

        stop = self._remove(session)

        stop.assert_called_once_with(session_id=str(session.pk), app_id=str(self.app.pk), sandbox_id=str(machine.pk))
        self._stop_late(session, str(machine.pk))
        self.assertEqual(self.box.stopped_devs, [AgentSandbox.app_folder(self.app.key)])

    def test_should_not_stop_dev_once_the_chat_works_on_the_app_again(self) -> None:
        session = self._chat(self.admin, app=self.app)
        machine = self._up(session)
        self._remove(session)

        AppBuilds.add(session, self.admin, self.app.pk)
        self._stop_late(session, str(machine.pk))

        self.assertEqual(self.box.stopped_devs, [])

    def test_should_not_stop_dev_in_a_sandbox_started_since(self) -> None:
        session = self._chat(self.admin, app=self.app)
        self._up(session)
        self._remove(session)

        self._stop_late(session, 'an-older-sandbox')

        self.assertEqual(self.box.stopped_devs, [])

    def _up(self, session):
        machine = session.sandboxes.get()
        machine.endpoint = 'http://box'
        machine.save(update_fields=['endpoint'])
        return machine

    def _remove(self, session):
        with (
            patch('apps.studio_apps.tasks.stop_app_dev.delay') as stop,
            self.captureOnCommitCallbacks(execute=True),
        ):
            AppBuilds.remove(session, self.app.pk)
        return stop

    def _stop_late(self, session, sandbox_id: str) -> None:
        with patch('apps.sandboxes.services.sandbox_service.SandboxService.attach', return_value=self.box):
            stop_app_dev(session_id=str(session.pk), app_id=str(self.app.pk), sandbox_id=sandbox_id)

    def _development(self) -> dict:
        listed = self.client.get(f'/api/organizations/{self.workspace.pk}/apps/').data
        return next(row['outside']['development'] for row in listed if row['outside'] and row['outside']['development'])

    def _chat_key(self, session) -> DeveloperKey:
        return DeveloperKeys().of(ChatDevKeys.issue(session))

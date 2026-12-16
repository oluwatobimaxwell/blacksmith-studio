"""A teammate's commands for the project's server, run once the person allows them, and its changes to an
environment's variables, never a secret."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.urls import reverse
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.test import APITestCase

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.previews.__tests__._factories import seed_starter_project
from apps.previews.models import PreviewVariable
from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services.git_gate import GitGrants
from apps.sprints.models import TaskRun
from apps.sprints.services.page_views import PageViews
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.utils.enums import ProjectSessionKind

from apps.deployments.enums import EnvironmentKind, ServerCommandState
from apps.deployments.models import ServerCommand
from apps.deployments.services import DeploySetups, DeployTargets, Environments, ServerCommands, TargetVariables
from apps.deployments.__tests__.tests_environments import _online_machine, _targets, _variable
from apps.deployments.__tests__.tests_variable_references import COMPOSE

SENT = 'apps.machines.services.agent_channel.get_channel_layer'


class _SessionChat(APITestCase):
    """A DevOps chat on a project with a server, its sandbox's tools, and a turn under way."""

    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.client.force_authenticate(self.project.user)
        self.machine = _online_machine(self.project)
        DeploySetups().update(self.project, **_targets(self.machine))
        self.staging = Environments.staging(self.project)
        self.session = ProjectSessionService.current(self.project, self.project.user, ProjectSessionKind.DEVOPS)
        self.run = TaskRun.objects.create(session=self.session, agent_slug='yusuf')
        sandbox = Sandbox.objects.create(project=self.project, session=self.session, state=SandboxState.READY)
        self.token = GitGrants().open(sandbox=sandbox, branch='devops/x').agent_tools_url.rstrip('/').split('/')[-2]
        self.layer = mock.Mock(group_send=mock.AsyncMock())
        patcher = mock.patch(SENT, return_value=self.layer)
        patcher.start()
        self.addCleanup(patcher.stop)

    def tool(self, name: str, **data):
        return self.client.post(reverse('session-tool', kwargs={'token': self.token, 'name': name}), data, format='json')

    def waiting(self, command_id: str):
        kwargs = {'token': self.token, 'name': 'run_on_server', 'waiting_on': f'command/{command_id}'}
        return self.client.get(reverse('session-tool-waiting', kwargs=kwargs))

    def chat(self, rest: str):
        return f'/api/project-sessions/{self.session.pk}/server-commands/{rest}'

    def ask_to_run(self, command: str = 'docker compose ps') -> ServerCommand:
        answer = self.tool('run_on_server', command=command, why='To see which services are up.')
        self.assertEqual(answer.status_code, 202)
        return ServerCommand.objects.get(pk=answer['Location'].rsplit('/', 1)[-1])


class RunOnServerTests(_SessionChat):
    def test_should_wait_for_the_person_and_show_them_the_command(self) -> None:
        command = self.ask_to_run()

        listed = self.client.get(self.chat('')).json()
        still = self.waiting(str(command.pk))

        self.assertEqual([(each['command'], each['state']) for each in listed], [('docker compose ps', 'waiting')])
        self.assertEqual(still.status_code, 202)
        self.layer.group_send.assert_not_awaited()

    def test_should_send_an_allowed_command_to_the_server_with_the_secrets_to_mask(self) -> None:
        _variable(self.project, 'API_KEY', 'sk-123456', environment=self.staging, is_secret=True)
        command = self.ask_to_run()

        allowed = self.client.post(self.chat(f'{command.pk}/allow/'))

        self.assertEqual((allowed.status_code, allowed.json()['state']), (200, 'running'))
        sent = self.layer.group_send.await_args.args[1]
        self.assertEqual(sent['type'], 'machine.command')
        self.assertEqual(
            (sent['command']['command'], sent['command']['name'], sent['command']['masked']),
            ('docker compose ps', self.staging.label, ['sk-123456']),
        )

    def test_should_give_the_teammate_what_it_printed_once_it_ends(self) -> None:
        command = self.ask_to_run()
        self.client.post(self.chat(f'{command.pk}/allow/'))

        ServerCommands.output(self.machine.pk, {'id': str(command.pk), 'lines': ['web-1  running', 'db-1  running']})
        ServerCommands.finish(self.machine.pk, {'id': str(command.pk), 'exit_code': 0})
        done = self.waiting(str(command.pk))

        self.assertEqual(done.status_code, 200)
        self.assertIn('Exit code 0.', done.content.decode())
        self.assertIn('db-1  running', done.content.decode())
        self.assertEqual(ServerCommand.objects.get(pk=command.pk).state, ServerCommandState.SUCCEEDED)

    def test_should_take_nothing_from_another_server(self) -> None:
        command = self.ask_to_run()
        self.client.post(self.chat(f'{command.pk}/allow/'))
        other = _online_machine(seed_starter_project(email='other@example.com'), name='Elsewhere')

        ServerCommands.finish(other.pk, {'id': str(command.pk), 'exit_code': 0})

        self.assertEqual(ServerCommand.objects.get(pk=command.pk).state, ServerCommandState.RUNNING)

    def test_should_tell_the_teammate_a_declined_command_did_not_run(self) -> None:
        command = self.ask_to_run()

        self.client.post(self.chat(f'{command.pk}/decline/'))
        told = self.waiting(str(command.pk))

        self.assertEqual(told.status_code, 200)
        self.assertIn('declined', told.content.decode())
        self.layer.group_send.assert_not_awaited()

    def test_should_refuse_to_answer_a_command_twice(self) -> None:
        command = self.ask_to_run()
        self.client.post(self.chat(f'{command.pk}/decline/'))

        again = self.client.post(self.chat(f'{command.pk}/allow/'))

        self.assertEqual(again.status_code, 400)
        self.layer.group_send.assert_not_awaited()

    def test_should_not_run_a_command_nobody_waits_for_any_more(self) -> None:
        command = self.ask_to_run()
        TaskRun.objects.filter(pk=self.run.pk).update(state='completed')

        allowed = self.client.post(self.chat(f'{command.pk}/allow/'))

        self.assertEqual(allowed.status_code, 400)
        self.assertEqual(ServerCommand.objects.get(pk=command.pk).state, ServerCommandState.EXPIRED)

    def test_should_expire_a_command_left_unanswered(self) -> None:
        command = self.ask_to_run()
        ServerCommand.objects.filter(pk=command.pk).update(created_at=timezone.now() - timedelta(minutes=11))

        told = self.waiting(str(command.pk))

        self.assertEqual(told.status_code, 200)
        self.assertIn('did not allow the command', told.content.decode())

    def test_should_drop_a_command_still_waiting_when_the_teammate_asks_another(self) -> None:
        first = self.ask_to_run('df -h')

        self.ask_to_run()

        self.assertEqual(ServerCommand.objects.get(pk=first.pk).state, ServerCommandState.EXPIRED)

    def test_should_refuse_when_the_server_is_offline(self) -> None:
        Machine.objects.filter(pk=self.machine.pk).update(state=MachineState.OFFLINE)

        answer = self.tool('run_on_server', command='docker compose ps', why='Check.')

        self.assertEqual(answer.status_code, 409)
        self.assertIn('offline', answer.content.decode())

    def test_should_refuse_a_runner_too_old_to_run_commands(self) -> None:
        Machine.objects.filter(pk=self.machine.pk).update(facts={'agent': '5'})

        answer = self.tool('run_on_server', command='docker compose ps', why='Check.')

        self.assertEqual(answer.status_code, 409)
        self.assertIn('too old', answer.content.decode())


class AgentVariableTests(_SessionChat):
    def setUp(self) -> None:
        super().setUp()
        setup = DeploySetups.of(self.project)
        self.target = DeployTargets.of(setup, EnvironmentKind.STAGING)
        self.feature = DeployTargets.of(setup, EnvironmentKind.FEATURE) or DeployTargets.create(setup, name='Feature', kind='feature')
        for patcher in (
            mock.patch('apps.deployments.services.target_configs.PreviewSource.default_branch', return_value='main'),
            mock.patch('apps.deployments.services.compose_services.PreviewSource.read', return_value=COMPOSE),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)

    def confirmed(self, name: str, **data):
        """The tool asked, its proposal confirmed by the developer from the chat, and its answer once made."""
        asked = self.tool(name, **data)
        if asked.status_code != 202:
            return asked
        proposal_id = asked['Location'].rstrip('/').rsplit('/', 1)[-1]
        confirmed = self.client.post(f'/api/project-sessions/{self.session.pk}/agent-proposals/{proposal_id}/confirm/')
        self.assertEqual(confirmed.status_code, 200, confirmed.content)
        return self.client.get(asked['Location'])

    def own(self, key: str, value: str, target=None, is_secret: bool = False) -> PreviewVariable:
        return TargetVariables(target or self.target).create(key=key, value=value, is_secret=is_secret, user=self.project.user)

    def test_should_add_a_variable_for_staging_when_nothing_is_looked_at(self) -> None:
        asked = self.tool('set_variable', key='LOG_LEVEL', value='debug')
        self.assertEqual(asked.status_code, 202)
        self.assertFalse(PreviewVariable.objects.filter(key='LOG_LEVEL').exists())

        answer = self.confirmed('set_variable', key='LOG_LEVEL', value='debug')

        variable = PreviewVariable.objects.get(key='LOG_LEVEL')
        self.assertEqual(answer.status_code, 200)
        self.assertEqual((variable.value, variable.is_secret, variable.deploy_target_id), ('debug', False, self.target.pk))

    def test_should_act_on_the_environment_the_developer_is_looking_at(self) -> None:
        ProjectSessionService().send(self.session, author=self.project.user, body='Set it', view={'kind': 'infrastructures', 'environment': str(self.feature.pk), 'page': 'variables'})

        answer = self.confirmed('set_variable', key='LOG_LEVEL', value='debug')

        self.assertEqual(answer.status_code, 200)
        self.assertEqual(PreviewVariable.objects.get(key='LOG_LEVEL').deploy_target_id, self.feature.pk)
        self.assertIn(self.feature.name, answer.content.decode())

    def test_should_act_on_the_environment_it_names(self) -> None:
        self.confirmed('set_variable', key='LOG_LEVEL', value='debug', environment=self.feature.name.upper())
        unknown = self.tool('set_variable', key='LOG_LEVEL', value='debug', environment='Nowhere')

        self.assertEqual(PreviewVariable.objects.get(key='LOG_LEVEL').deploy_target_id, self.feature.pk)
        self.assertEqual(unknown.status_code, 404)
        self.assertIn(self.feature.name, unknown.content.decode())

    def test_should_refuse_a_reference_that_cannot_be_resolved(self) -> None:
        answer = self.tool('set_variable', key='API_URL', value='{env.variables.MISSING}/v1')

        self.assertEqual(answer.status_code, 409)
        self.assertIn('MISSING', answer.content.decode())
        self.assertFalse(PreviewVariable.objects.filter(key='API_URL').exists())

    def test_should_show_what_a_reference_gives(self) -> None:
        self.own('API_HOST', 'api.example.dev')
        self.own('API_URL', 'https://{env.variables.API_HOST}/v1')

        text = self.tool('variables').content.decode()

        self.assertIn('API_URL = https://{env.variables.API_HOST}/v1  (gives https://api.example.dev/v1)', text)

    def test_should_list_the_references_an_environment_can_use(self) -> None:
        text = self.tool('references', environment=self.feature.name).content.decode()

        self.assertIn('{env.configs.kind} = feature', text)
        self.assertIn('{env.configs.branch} = <branch>', text)
        self.assertIn('never a value', text)

    def test_should_tell_the_teammate_where_the_developer_is(self) -> None:
        view = PageViews.validate({'kind': 'infrastructures', 'environment': str(self.feature.pk), 'page': 'variables'})

        spoken = PageViews.spoken(self.project, view, 'Set it')

        self.assertTrue(spoken.startswith(f"(Sent from Infrastructures, on {self.feature.name}'s Variables page."))
        self.assertIn('each branch deploys on its own', spoken)
        self.assertTrue(spoken.endswith('\n\nSet it'))
        self.assertEqual(PageViews.spoken(self.project, {}, 'Hi'), 'Hi')

    def test_should_refuse_a_view_of_no_known_kind(self) -> None:
        for view in ({'kind': 'nowhere'}, {'kind': 'infrastructures', 'page': 'variables'}):
            with self.subTest(view=view), self.assertRaises(ValidationError):
                PageViews.validate(view)

    def test_should_change_a_shared_variables_value(self) -> None:
        _variable(self.project, 'LOG_LEVEL', 'info')

        answer = self.confirmed('set_variable', key='LOG_LEVEL', value='debug', shared=True)

        self.assertEqual(answer.status_code, 200)
        self.assertEqual(PreviewVariable.objects.get(key='LOG_LEVEL').value, 'debug')

    def test_should_leave_a_secret_to_the_person(self) -> None:
        self.own('API_KEY', 'sk-123456', is_secret=True)

        changed = self.tool('set_variable', key='API_KEY', value='sk-other')
        removed = self.tool('remove_variable', key='API_KEY')

        self.assertEqual((changed.status_code, removed.status_code), (409, 409))
        self.assertIn('Variables page', changed.content.decode())
        self.assertEqual(PreviewVariable.objects.get(key='API_KEY').value, 'sk-123456')

    def test_should_remove_a_variable(self) -> None:
        self.own('LOG_LEVEL', 'info')

        answer = self.confirmed('remove_variable', key='LOG_LEVEL')

        self.assertEqual(answer.status_code, 200)
        self.assertFalse(PreviewVariable.objects.filter(key='LOG_LEVEL').exists())


class ServerCommandEventsTests(_SessionChat):
    """Each change of a command reaches its chat's card, so the card never asks again."""

    def sent(self, bus) -> list[str]:
        return [call.kwargs['command']['state'] for call in bus.server_command.publish.call_args_list]

    def test_should_tell_the_chat_when_a_command_is_asked_for_and_answered(self) -> None:
        with mock.patch('apps.deployments.services.server_command_events.RealtimeBus') as bus:
            command = self.ask_to_run()
            self.client.post(self.chat(f'{command.pk}/decline/'))

        self.assertEqual(self.sent(bus), [ServerCommandState.WAITING, ServerCommandState.DECLINED])
        self.assertEqual(bus.server_command.publish.call_args.kwargs['session_id'], str(self.session.pk))

    def test_should_expire_an_unanswered_command_without_anyone_reading_the_list(self) -> None:
        command = self.ask_to_run()
        ServerCommand.objects.filter(pk=command.pk).update(created_at=timezone.now() - timedelta(minutes=11))

        with mock.patch('apps.deployments.services.server_command_events.RealtimeBus') as bus:
            ServerCommands.settle({})

        command.refresh_from_db()
        self.assertEqual(command.state, ServerCommandState.EXPIRED)
        self.assertEqual(self.sent(bus), [ServerCommandState.EXPIRED])

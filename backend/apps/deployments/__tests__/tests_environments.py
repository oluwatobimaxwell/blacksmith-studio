"""A project's environments on its workspace's server: its setup, variables shared and its own, and deploying."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.test import SimpleTestCase, TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services import AgentVersion, MachineJoin, MachineLinks
from apps.previews.__tests__._factories import seed_starter_project, seed_user
from apps.previews.enums import VariableTarget
from apps.previews.services import PreviewVariables, SourceCommit

from apps.deployments.enums import DeploymentState, EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment
from apps.deployments.services import (
    ComposeDeploys,
    ComposeServices,
    DeploySetups,
    Deployments,
    DeploymentSweep,
    EnvironmentDeploys,
    Environments,
    EnvironmentVariables,
)

COMMIT = SourceCommit(sha='a' * 40, branch='main', message='Add the booking form\n\nDetails', author='builder')
IN_MEMORY = override_settings(
    CHANNEL_LAYERS={'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}}, MACHINE_DOMAIN='example.dev',
)


def _online_machine(project, name: str = 'Staging box') -> Machine:
    _, command = MachineLinks().link(organization=project.organization, user=project.user, name=name)
    machine, _ = MachineJoin().join(command.rsplit(' ', 1)[-1], {'agent': AgentVersion.CURRENT})
    Machine.objects.filter(pk=machine.pk).update(state=MachineState.ONLINE)
    machine.refresh_from_db()
    return machine


def _serve_staging(project, machine: Machine) -> Deployment:
    """Staging live on `machine`, where a branch's first deploy copies its data from."""
    staging = Environments.staging(project)
    return Deployment.objects.create(
        environment=staging, machine=machine, name=staging.label, compose_file='compose.yml', state=DeploymentState.SUCCEEDED,
    )


def _targets(machine: Machine) -> dict:
    """Every kind of environment pointed at the machine's infrastructure."""
    return {field: machine.infrastructure_id for field in ('production_target', 'staging_target', 'feature_target')}


def _variable(project, key: str, value: str, environment=None, is_secret: bool = False):
    return PreviewVariables().create(
        project, target=VariableTarget.COMPOSE, key=key, value=value, is_secret=is_secret, environment=environment,
    )


class SetupTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()

    def test_should_take_only_this_workspaces_servers_and_a_valid_web_service(self) -> None:
        machine = _online_machine(self.project)
        other = _online_machine(seed_starter_project(email='other@example.com'), name='Elsewhere')

        setup = DeploySetups().update(self.project, **_targets(machine), web_services=[{'service': 'web', 'port': 8000}])

        self.assertEqual((DeploySetups.target(setup, EnvironmentKind.STAGING), setup.compose_file), (machine.infrastructure, 'compose.yml'))
        for changes in ({'staging_target': other.infrastructure_id}, {'web_services': [{'service': 'web', 'port': 0}]}, {'compose_file': '../compose.yml'}):
            with self.subTest(changes=changes), self.assertRaises(DeployRefused):
                DeploySetups().update(self.project, **changes)


COMPOSE = b'''
services:
  web:
    build: ./frontend
    ports: ["3000:5173"]
  api:
    build: ./backend
    expose: ["8000"]
  db:
    image: postgres:16
  cache:
    image: redis
    ports:
      - target: 6379
'''


class ComposeServicesTests(SimpleTestCase):
    def test_should_list_each_service_with_the_port_it_listens_on_inside_its_container(self) -> None:
        services = ComposeServices.parse(COMPOSE, 'compose.yml')

        self.assertEqual([(each.name, each.port) for each in services], [('web', 5173), ('api', 8000), ('db', None), ('cache', 6379)])

    def test_should_list_the_ports_each_service_opens_on_the_server(self) -> None:
        services = ComposeServices.parse(COMPOSE, 'compose.yml')

        self.assertEqual([each.ports for each in services], [({'published': 3000, 'target': 5173},), (), (), ()])

    def test_should_say_why_a_file_cannot_be_read(self) -> None:
        for data, message in ((b'services: [', 'not valid YAML'), (b'name: shop', 'defines no services')):
            with self.subTest(message=message), self.assertRaisesMessage(DeployRefused, message):
                ComposeServices.parse(data, 'compose.yml')


class EnvironmentVariableTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.staging = Environments.staging(self.project)

    def test_should_give_staging_a_label_from_the_projects_name(self) -> None:
        self.assertEqual(self.staging.kind, EnvironmentKind.STAGING)
        self.assertEqual(self.staging.label, f'corner-shop-storefront-{self.project.pk.hex[:4]}')
        self.assertEqual(Environments.of(self.project), [self.staging])

    def test_should_give_a_service_an_address_part_dns_allows(self) -> None:
        from apps.deployments.services import EnvironmentLabels

        self.assertEqual(EnvironmentLabels.for_service('shop-3f9a', 'my_api', is_first=False), 'shop-3f9a-my-api')
        self.assertEqual(EnvironmentLabels.for_service('shop-3f9a', 'web', is_first=True), 'shop-3f9a')

    def test_should_shorten_a_long_name_on_a_whole_word(self) -> None:
        from apps.deployments.services import EnvironmentLabels

        self.assertEqual(EnvironmentLabels.shortened('clinic-appointment-booking-2'), 'clinic-appointment')
        self.assertEqual(EnvironmentLabels.shortened('a' * 30), 'a' * 24)

    def test_should_let_an_environments_own_variable_win_over_a_shared_one(self) -> None:
        _variable(self.project, 'API_URL', 'https://shared')
        _variable(self.project, 'API_URL', 'https://staging', environment=self.staging)
        _variable(self.project, 'API_KEY', 'sk-123456', is_secret=True)

        resolved = EnvironmentVariables().resolved(self.staging)
        listing = EnvironmentVariables().listing(self.staging)

        self.assertEqual(resolved.values['compose'], {'API_KEY': 'sk-123456', 'API_URL': 'https://staging'})
        self.assertEqual(resolved.secret_keys, frozenset({'API_KEY'}))
        self.assertEqual(([v.key for v in listing.shared], [v.key for v in listing.own]), (['API_KEY', 'API_URL'], ['API_URL']))

    def test_should_keep_compose_variables_out_of_the_preview(self) -> None:
        _variable(self.project, 'API_URL', 'https://shared')

        self.assertEqual(PreviewVariables().list(self.project).variables, [])


@IN_MEMORY
class DeployTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.staging = Environments.staging(self.project)
        self.machine = _online_machine(self.project)
        self.source = mock.patch.multiple(
            'apps.deployments.services.environment_deploys.PreviewSource',
            default_branch=mock.Mock(return_value='main'), commit=mock.Mock(return_value=COMMIT),
            link=mock.Mock(return_value='https://codeload.example/a.tar.gz'),
        )
        self.source.start()
        self.addCleanup(self.source.stop)

    def _set_up(self) -> None:
        DeploySetups().update(
            self.project, **_targets(self.machine), web_services=[{'service': 'web', 'port': 3000}, {'service': 'api', 'port': 8000}],
        )

    def test_should_say_where_to_deploy_before_deploying(self) -> None:
        with self.assertRaisesMessage(DeployRefused, 'Pick where staging deploys'):
            EnvironmentDeploys().deploy(self.staging)


    def test_should_deploy_the_branchs_newest_commit_with_its_variables_and_not_twice_at_once(self) -> None:
        self._set_up()
        _variable(self.project, 'API_KEY', 'sk-123456', is_secret=True)

        with mock.patch('apps.machines.tasks.point_machine_dns.delay'):
            deployment = EnvironmentDeploys().deploy(self.staging, user=self.project.user)

        self.assertEqual((deployment.environment, deployment.started_by, deployment.branch), (self.staging, self.project.user, 'main'))
        self.assertEqual((deployment.commit_message, deployment.name), ('Add the booking form', self.staging.label))
        hosts = [each['host'] for each in deployment.addresses]
        self.assertTrue(hosts[0].startswith(f'{self.staging.label}.staging-box-'))
        self.assertTrue(hosts[1].startswith(f'{self.staging.label}-api.staging-box-'))
        self.assertEqual(deployment.variables_digest, EnvironmentVariables().resolved(self.staging).digest)
        with self.assertRaisesMessage(DeployRefused, 'deploying now'):
            EnvironmentDeploys().deploy(self.staging)

    def test_should_refuse_a_server_whose_agent_is_older_and_say_how_to_update_it(self) -> None:
        self._set_up()
        Machine.objects.filter(pk=self.machine.pk).update(facts={'agent': str(AgentVersion.DEPLOYS_FROM - 1)})

        with self.assertRaisesMessage(DeployRefused, 'runs an older version of Blacksmith Experience'):
            EnvironmentDeploys().deploy(self.staging)

    def test_should_stop_a_running_deploy_tell_its_server_and_let_another_start(self) -> None:
        self._set_up()
        with mock.patch('apps.machines.tasks.point_machine_dns.delay'):
            deployment = EnvironmentDeploys().deploy(self.staging, user=self.project.user)
        layer = mock.Mock(group_send=mock.AsyncMock())

        with mock.patch('apps.machines.services.agent_channel.get_channel_layer', return_value=layer):
            stopped = Deployments.stop(deployment, user=self.project.user)

        self.assertEqual((stopped.state, stopped.sealed_instructions), (DeploymentState.STOPPED, ''))
        self.assertIn('stopped this deploy', stopped.error)
        self.assertIsNotNone(stopped.finished_at)
        self.assertEqual(layer.group_send.await_args.args[1], {'type': 'machine.stop_deploy', 'id': str(deployment.pk)})
        self.assertEqual(ComposeDeploys.unfinished(self.machine.pk), [])
        with self.assertRaisesMessage(DeployRefused, 'already ended'):
            Deployments.stop(stopped, user=self.project.user)
        with mock.patch('apps.machines.tasks.point_machine_dns.delay'):
            self.assertEqual(EnvironmentDeploys().deploy(self.staging).state, DeploymentState.RUNNING)

    def test_should_deploy_a_commit_again_when_named(self) -> None:
        from apps.previews.services import PreviewSource

        self._set_up()
        with mock.patch('apps.machines.tasks.point_machine_dns.delay'):
            EnvironmentDeploys().deploy(self.staging, commit_sha='b' * 40)

        PreviewSource.commit.assert_called_with('b' * 40, branch='main')

    def test_should_ask_for_a_deploy_once_its_variables_changed_since_it_went_live(self) -> None:
        self._set_up()
        with mock.patch('apps.machines.tasks.point_machine_dns.delay'):
            deployment = EnvironmentDeploys().deploy(self.staging)
        Deployment.objects.filter(pk=deployment.pk).update(state=DeploymentState.SUCCEEDED)

        self.assertFalse(EnvironmentVariables().listing(self.staging).needs_redeploy)
        _variable(self.project, 'DEBUG', '1', environment=self.staging)
        self.assertTrue(EnvironmentVariables().listing(self.staging).needs_redeploy)

    def test_should_fail_a_deploy_its_server_stopped_answering_about(self) -> None:
        self._set_up()
        with mock.patch('apps.machines.tasks.point_machine_dns.delay'):
            deployment = EnvironmentDeploys().deploy(self.staging)
        Deployment.objects.filter(pk=deployment.pk).update(created_at=timezone.now() - timedelta(hours=1))

        self.assertEqual(DeploymentSweep.sweep(), 1)
        deployment.refresh_from_db()
        self.assertEqual((deployment.state, deployment.sealed_instructions), (DeploymentState.FAILED, ''))


@IN_MEMORY
class EnvironmentApiTests(APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.client.force_authenticate(self.project.user)

    def url(self, rest: str = '') -> str:
        return f'/api/deployments/{self.project.pk}/{rest}'

    def test_should_set_up_list_and_add_variables_shared_or_its_own(self) -> None:
        machine = _online_machine(self.project)

        setup = self.client.patch(self.url('setup/'), {'staging_target': str(machine.infrastructure_id), 'web_services': [{'service': 'web', 'port': 8000}]}, format='json')
        environments = self.client.get(self.url('environments/'))
        staging = environments.data[0]['id']
        shared = self.client.post(self.url(f'environments/{staging}/variables/'), {'key': 'API_URL', 'value': 'x', 'shared': True}, format='json')
        own = self.client.post(self.url(f'environments/{staging}/variables/import/'), {'text': 'DEBUG=1\nAPI_URL=y'}, format='json')
        listing = self.client.get(self.url(f'environments/{staging}/variables/'))

        self.assertEqual((setup.status_code, setup.data['staging_target'], setup.data['infrastructures'][0]['name']), (200, str(machine.infrastructure_id), 'Staging box'))
        self.assertEqual((setup.data['workspace_id'], setup.data['can_link_machines']), (str(self.project.organization_id), True))
        self.assertEqual((environments.data[0]['kind'], environments.data[0]['latest']), ('staging', None))
        self.assertEqual((shared.status_code, own.data['created']), (201, 2))
        self.assertEqual(([v['key'] for v in listing.data['shared']], [v['key'] for v in listing.data['own']]), (['API_URL'], ['API_URL', 'DEBUG']))

    def test_should_give_a_deploys_build_log_after_the_part_already_read(self) -> None:
        machine = _online_machine(self.project)
        staging = Environments.staging(self.project)
        deploy = Deployment.objects.create(machine=machine, environment=staging, name=staging.label, compose_file='compose.yml', log='abc\ndef\n')

        whole = self.client.get(self.url(f'deployments/{deploy.pk}/')).data
        rest = self.client.get(self.url(f'deployments/{deploy.pk}/?after=4')).data
        afresh = self.client.get(self.url(f'deployments/{deploy.pk}/?after=99')).data

        self.assertEqual((whole['log'], whole['log_cursor']), ('abc\ndef\n', 8))
        self.assertEqual((rest['log'], rest['log_cursor']), ('def\n', 8))
        self.assertEqual(afresh['log'], 'abc\ndef\n')

    def test_should_stop_a_deploy_of_this_project_only(self) -> None:
        machine = _online_machine(self.project)
        staging = Environments.staging(self.project)
        running = Deployment.objects.create(machine=machine, environment=staging, name=staging.label, compose_file='compose.yml')
        other = Deployment.objects.create(machine=machine, name='elsewhere', compose_file='compose.yml')

        with mock.patch('apps.machines.services.agent_channel.get_channel_layer', return_value=mock.Mock(group_send=mock.AsyncMock())):
            answer = self.client.post(self.url(f'deployments/{running.pk}/stop/'))
            refused = self.client.post(self.url(f'deployments/{other.pk}/stop/'))

        self.assertEqual((answer.status_code, answer.data['state']), (200, 'stopped'))
        self.assertEqual(refused.status_code, 400)

    def test_should_read_the_services_from_the_compose_file_on_the_default_branch(self) -> None:
        with mock.patch.multiple(
            'apps.deployments.services.compose_services.PreviewSource',
            default_branch=mock.Mock(return_value='main'), read=mock.Mock(return_value=COMPOSE),
        ):
            answer = self.client.get(self.url('setup/compose-services/'), {'file': 'compose.yml'})
            missing = self.client.get(self.url('setup/compose-services/'), {'file': '../compose.yml'})

        self.assertEqual((answer.data[1]['name'], answer.data[1]['port']), ('api', 8000))
        self.assertEqual(missing.status_code, 400)

    def test_should_read_the_services_on_the_branch_asked_for(self) -> None:
        read = mock.Mock(side_effect=[COMPOSE, None])
        with mock.patch.multiple(
            'apps.deployments.services.compose_services.PreviewSource', default_branch=mock.Mock(return_value='main'), read=read,
        ):
            answer = self.client.get(self.url('setup/compose-services/'), {'file': 'compose.yml', 'branch': 'develop'})
            gone = self.client.get(self.url('setup/compose-services/'), {'file': 'compose.prod.yml', 'branch': 'develop'})

        self.assertEqual((answer.status_code, read.call_args_list[0].args), (200, ('compose.yml', 'develop')))
        self.assertIn('There is no compose.prod.yml on develop.', str(gone.data))

    @override_settings(MACHINE_DOMAIN='example.dev')
    def test_should_say_where_each_service_would_be_served(self) -> None:
        machine = _online_machine(self.project)
        self.client.patch(self.url('setup/'), {'staging_target': str(machine.infrastructure_id)}, format='json')
        with mock.patch.multiple(
            'apps.deployments.services.compose_services.PreviewSource',
            default_branch=mock.Mock(return_value='main'), read=mock.Mock(return_value=COMPOSE),
        ), mock.patch('apps.machines.tasks.point_machine_dns.delay'):
            api = self.client.get(self.url('setup/compose-services/'), {'file': 'compose.yml'}).data[1]

        label = Environments.staging(self.project).label
        self.assertRegex(api['main_address'], rf'^{label}\.staging-box-[0-9a-f]{{4}}\.example\.dev$')
        self.assertTrue(api['address'].startswith(f'{label}-api.staging-box-'))

    def test_should_refuse_a_deploy_with_the_reason(self) -> None:
        staging = Environments.staging(self.project)

        answer = self.client.post(self.url(f'environments/{staging.pk}/deploy/'))

        self.assertEqual((answer.status_code, answer.data['detail']), (400, 'Pick where staging deploys in Settings first.'))

    def test_should_not_show_another_persons_project(self) -> None:
        self.client.force_authenticate(seed_user('stranger@example.com'))

        self.assertEqual(self.client.get(self.url('environments/')).status_code, 404)

"""Deploying a Compose project to a linked server: sent to its runner, and what the runner says back."""

from __future__ import annotations

from unittest.mock import patch

from channels.testing import WebsocketCommunicator
from django.test import TestCase, TransactionTestCase, override_settings

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services import MachineJoin, MachineLinks
from apps.organizations.__tests__.factories import make_academy, make_user

from apps.deployments.enums import DeploymentState
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment
from apps.deployments.services import ComposeDeploys, DeploymentProgress
from apps.deployments.web_entry import WebEntry

IN_MEMORY = override_settings(CHANNEL_LAYERS={'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}})


def _machine(state: str = MachineState.ONLINE, who: str = 'owner') -> tuple[Machine, str]:
    owner = make_user(email=f'{who}@example.com')
    org = make_academy(owner=owner, slug=f'{who}-workspace')
    _, command = MachineLinks().link(organization=org, user=owner, name='Box')
    machine, secret = MachineJoin().join(command.rsplit(' ', 1)[-1], {})
    Machine.objects.filter(pk=machine.pk).update(state=state)
    machine.refresh_from_db()
    return machine, secret


def _start(machine: Machine, **overrides) -> Deployment:
    given = {
        'name': 'shop-staging', 'source_url': 'https://codeload.example/shop.tar.gz', 'compose_file': 'compose.yml',
        'variables': {'DEBUG': '1', 'API_KEY': 'sk-123456'}, 'secrets': frozenset({'API_KEY'}), 'commit_sha': 'a' * 40,
        **overrides,
    }
    return ComposeDeploys().start(machine, **given)


@IN_MEMORY
class StartingTests(TestCase):
    def test_should_refuse_a_server_that_is_offline(self) -> None:
        machine, _ = _machine(MachineState.OFFLINE)

        with self.assertRaisesMessage(DeployRefused, 'Box is offline'):
            _start(machine)
        self.assertFalse(Deployment.objects.exists())

    def test_should_refuse_a_name_or_compose_file_compose_cannot_take(self) -> None:
        machine, _ = _machine()

        for overrides in ({'name': 'Shop Staging'}, {'compose_file': '../compose.yml'}, {'compose_file': '/etc/compose.yml'},
                          {'web': [WebEntry('web', 80, 'Shop!')]}, {'web': [WebEntry('web', 0, 'shop')]}):
            with self.subTest(overrides=overrides), self.assertRaises(DeployRefused):
                _start(machine, **overrides)

    @override_settings(MACHINE_DOMAIN='example.dev')
    def test_should_serve_the_web_service_under_the_servers_own_name(self) -> None:
        machine, _ = _machine()

        with patch('apps.machines.tasks.point_machine_dns.delay') as pointing:
            first = _start(machine, web=[WebEntry('web', 8000, 'shop')])
            second = _start(machine, web=[WebEntry('web', 8000, 'shop-feature')])

        machine.refresh_from_db()
        self.assertRegex(machine.subdomain, r'^box-[0-9a-f]{4}$')
        self.assertEqual((first.addresses[0]['host'], second.addresses[0]['host']), (f'shop.{machine.subdomain}.example.dev', f'shop-feature.{machine.subdomain}.example.dev'))
        pointing.assert_called_once_with(str(machine.pk))

    @override_settings(MACHINE_DOMAIN='')
    def test_should_refuse_an_address_where_none_is_set_up(self) -> None:
        machine, _ = _machine()

        with self.assertRaisesMessage(DeployRefused, 'not set up here'):
            _start(machine, web=[WebEntry('web', 8000, 'shop')])


@IN_MEMORY
class ProgressTests(TestCase):
    def setUp(self) -> None:
        self.machine, _ = _machine()
        self.deployment = _start(self.machine)

    def test_should_keep_the_log_and_how_it_ended(self) -> None:
        DeploymentProgress.log(self.machine.pk, {'id': str(self.deployment.pk), 'lines': ['Downloading', 'Built']})
        DeploymentProgress.log(self.machine.pk, {'id': str(self.deployment.pk), 'lines': ['Started']})
        DeploymentProgress.finish(self.machine.pk, {'id': str(self.deployment.pk), 'ok': False, 'error': 'Exit code 1.'})

        self.deployment.refresh_from_db()
        self.assertEqual(self.deployment.log, 'Downloading\nBuilt\nStarted\n')
        self.assertEqual((self.deployment.state, self.deployment.error), (DeploymentState.FAILED, 'Exit code 1.'))
        self.assertIsNotNone(self.deployment.finished_at)

    def test_should_keep_the_stage_a_deploy_has_reached(self) -> None:
        DeploymentProgress.stage(self.machine.pk, {'id': str(self.deployment.pk), 'stage': 'build', 'service': 'web'})
        DeploymentProgress.stage(self.machine.pk, {'id': str(self.deployment.pk), 'stage': 'nonsense'})

        self.deployment.refresh_from_db()
        self.assertEqual((self.deployment.stage, self.deployment.stage_service), ('build', 'web'))
        DeploymentProgress.stage(self.machine.pk, {'id': str(self.deployment.pk), 'stage': 'copy'})
        self.deployment.refresh_from_db()
        self.assertEqual(self.deployment.stage, 'copy')

    def test_should_take_nothing_from_another_server_or_once_it_has_ended(self) -> None:
        other, _ = _machine(who='other')
        DeploymentProgress.finish(other.pk, {'id': str(self.deployment.pk), 'ok': True})
        DeploymentProgress.log(self.machine.pk, {'id': 'not-an-id', 'lines': ['x']})
        DeploymentProgress.finish(self.machine.pk, {'id': str(self.deployment.pk), 'ok': True})
        DeploymentProgress.log(self.machine.pk, {'id': str(self.deployment.pk), 'lines': ['late']})

        self.deployment.refresh_from_db()
        self.assertEqual((self.deployment.state, self.deployment.log), (DeploymentState.SUCCEEDED, ''))


@IN_MEMORY
class RunnerConnectionTests(TransactionTestCase):
    async def test_should_send_the_deploy_to_the_runner_and_take_what_it_says(self) -> None:
        from asgiref.sync import sync_to_async

        from config.asgi import application

        machine, secret = await sync_to_async(_machine)()
        checking = patch('apps.machines.tasks.check_machine_reach.delay')
        checking.start()
        self.addCleanup(checking.stop)
        communicator = WebsocketCommunicator(
            application, '/ws/machines/agent/', headers=[(b'authorization', f'Bearer {secret}'.encode())],
        )
        self.assertTrue((await communicator.connect())[0])
        await communicator.receive_json_from()

        deployment = await sync_to_async(_start)(machine)
        sent = await communicator.receive_json_from()

        self.assertEqual((sent['type'], sent['id'], sent['name']), ('deploy', str(deployment.pk), 'shop-staging'))
        self.assertEqual((sent['variables'], sent['masked']), ({'DEBUG': '1', 'API_KEY': 'sk-123456'}, ['sk-123456']))
        await communicator.send_json_to({'type': 'deploy_log', 'id': sent['id'], 'lines': ['Started']})
        await communicator.send_json_to({'type': 'deploy_done', 'id': sent['id'], 'ok': True, 'error': ''})
        await communicator.receive_nothing(timeout=0.3)
        await communicator.disconnect()
        deployment = await sync_to_async(Deployment.objects.get)(pk=deployment.pk)
        self.assertEqual((deployment.state, deployment.log), (DeploymentState.SUCCEEDED, 'Started\n'))
        self.assertEqual(deployment.sealed_instructions, '')

    async def test_should_send_a_deploy_the_runner_missed_again_when_it_connects(self) -> None:
        from asgiref.sync import sync_to_async

        from config.asgi import application

        machine, secret = await sync_to_async(_machine)()
        deployment = await sync_to_async(_start)(machine)
        self.assertNotIn('sk-123456', deployment.sealed_instructions)
        checking = patch('apps.machines.tasks.check_machine_reach.delay')
        checking.start()
        self.addCleanup(checking.stop)
        communicator = WebsocketCommunicator(
            application, '/ws/machines/agent/', headers=[(b'authorization', f'Bearer {secret}'.encode())],
        )
        await communicator.connect()

        self.assertEqual((await communicator.receive_json_from())['type'], 'welcome')
        sent = await communicator.receive_json_from()
        self.assertEqual((sent['type'], sent['id'], sent['variables']['API_KEY']), ('deploy', str(deployment.pk), 'sk-123456'))
        await communicator.disconnect()

    def test_should_send_a_fresh_download_link_with_a_deploy_sent_again(self) -> None:
        from apps.previews.__tests__._factories import seed_starter_project

        from apps.deployments.services import Environments

        machine, _ = _machine()
        deployment = _start(machine, record={'environment': Environments.staging(seed_starter_project())})
        with patch('apps.deployments.services.compose_deploys.PreviewSource.link', return_value='https://codeload.example/fresh.tar.gz') as link:
            sent = ComposeDeploys.unfinished(machine.pk)

        self.assertEqual(sent[0]['source_url'], 'https://codeload.example/fresh.tar.gz')
        link.assert_called_once_with(deployment.commit_sha)

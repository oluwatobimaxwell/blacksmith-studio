"""A terminal in the served deploy's container: opened only for its managers on a server that can, and relayed only
from the machine it was opened on."""

from __future__ import annotations

from unittest import mock

from django.core.cache import cache
from django.test import TestCase, override_settings

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services import AgentChannel
from apps.previews.__tests__._factories import seed_starter_project

from apps.deployments.enums import DeploymentState
from apps.deployments.errors import DeployRefused, TerminalRefused
from apps.deployments.models import Deployment, TerminalSession
from apps.deployments.services import ContainerTerminals, Environments
from apps.deployments.__tests__.tests_environments import _online_machine

LOCAL_CACHE = override_settings(CACHES={'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache', 'LOCATION': 'terminals'}})
SENT = 'apps.deployments.services.container_terminals.get_channel_layer'
AGENT_SENT = 'apps.machines.services.agent_channel.get_channel_layer'


@LOCAL_CACHE
class ContainerTerminalTests(TestCase):
    def setUp(self) -> None:
        cache.clear()
        self.project = seed_starter_project()
        self.machine = _online_machine(self.project)
        self.staging = Environments.staging(self.project)
        self.live = self._deploy(DeploymentState.SUCCEEDED)
        self.layer = mock.Mock(group_send=mock.AsyncMock())
        for sent in (SENT, AGENT_SENT):
            patcher = mock.patch(sent, return_value=self.layer)
            patcher.start()
            self.addCleanup(patcher.stop)

    def _deploy(self, state: str) -> Deployment:
        return Deployment.objects.create(
            machine=self.machine, environment=self.staging, name=self.staging.label, compose_file='compose.yml', state=state,
        )

    def _open(self, user=None, deployment=None, container: str = 'shop-web-1') -> TerminalSession:
        return ContainerTerminals().open(
            user=user or self.project.user, project_id=str(self.project.pk), deployment_id=str((deployment or self.live).pk),
            container=container, cols='120', rows='32',
        )

    def test_should_ask_the_server_to_open_a_shell_in_the_container_and_keep_who_opened_it(self) -> None:
        session = self._open()

        group, event = self.layer.group_send.await_args.args
        self.assertEqual(group, AgentChannel.group(self.machine.pk))
        self.assertEqual(event['message'], {
            'type': 'terminal_open', 'id': str(session.pk), 'project': self.live.name, 'container': 'shop-web-1', 'cols': 120, 'rows': 32,
        })
        self.assertEqual((session.opened_by, session.container, session.machine), (self.project.user, 'shop-web-1', self.machine))

    def test_should_refuse_a_deploy_that_is_not_the_one_served(self) -> None:
        older = self.live
        self.live = self._deploy(DeploymentState.SUCCEEDED)

        with self.assertRaises(DeployRefused):
            self._open(deployment=older)

    def test_should_refuse_an_offline_server_and_an_old_runner(self) -> None:
        Machine.objects.filter(pk=self.machine.pk).update(facts={'agent': '6'})
        with self.assertRaisesMessage(TerminalRefused, 'older runner'):
            self._open()

        Machine.objects.filter(pk=self.machine.pk).update(state=MachineState.OFFLINE)
        with self.assertRaisesMessage(TerminalRefused, 'offline'):
            self._open()

    def test_should_relay_the_runner_only_from_the_machine_it_was_opened_on_and_keep_how_it_ended(self) -> None:
        session = self._open()
        self.layer.group_send.reset_mock()

        ContainerTerminals.receive('another-machine', {'type': 'terminal_output', 'id': str(session.pk), 'data': 'aGk='})
        self.layer.group_send.assert_not_awaited()

        ContainerTerminals.receive(self.machine.pk, {'type': 'terminal_exit', 'id': str(session.pk), 'code': 0})

        group, event = self.layer.group_send.await_args.args
        self.assertEqual(group, ContainerTerminals.group(session.pk))
        self.assertEqual(event['event']['code'], 0)
        session.refresh_from_db()
        self.assertIsNotNone(session.ended_at)

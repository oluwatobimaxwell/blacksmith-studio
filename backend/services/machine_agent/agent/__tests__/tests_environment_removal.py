"""An environment taken off this server: one that moved, its data kept; a branch taken down, its data and folder gone."""

from __future__ import annotations

import asyncio
import tempfile
from pathlib import Path
from unittest import mock

from django.test import SimpleTestCase

from services.machine_agent.agent.deploys import Deploys
from services.machine_agent.agent.environment_removal import EnvironmentRemoval
from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.__tests__.tests_deploys import _drain


class EnvironmentRemovalTests(SimpleTestCase):
    def _removed(self, returncode: int, output: bytes = b'', is_stack: bool = False, folder: Path | None = None) -> tuple[tuple, list[dict]]:
        commands, sent = self._run_all(returncode, output, is_stack, folder)
        return commands[-1], sent

    def _run_all(self, returncode: int, output: bytes = b'', is_stack: bool = False, folder: Path | None = None) -> tuple[list[tuple], list[dict]]:
        outbox = Outbox()
        process = mock.Mock(returncode=returncode, communicate=mock.AsyncMock(return_value=(output, None)))
        listing = mock.Mock(returncode=0 if is_stack else 1, communicate=mock.AsyncMock(return_value=(b'shop-staging_web\n' if is_stack else b'', None)))
        volumes = mock.Mock(returncode=0, communicate=mock.AsyncMock(return_value=(b'shop-staging_db\n', None)))

        async def spawn(*command, **kwargs):
            if command[:3] == ('docker', 'stack', 'services'):
                return listing
            return volumes if command[:3] == ('docker', 'volume', 'ls') else process

        with mock.patch('asyncio.create_subprocess_exec', side_effect=spawn) as spawned:
            asyncio.run(EnvironmentRemoval('shop-staging', outbox, folder).run())
        return [call.args for call in spawned.call_args_list if call.args[:3] != ('docker', 'stack', 'services')], _drain(outbox)

    def test_should_remove_a_stack_swarm_runs_across_nodes(self) -> None:
        command, sent = self._removed(0, is_stack=True)

        self.assertEqual(command, ('docker', 'stack', 'rm', '--detach=false', 'shop-staging'))
        self.assertTrue(sent[0]['ok'])

    def test_should_take_its_containers_down_by_name_and_keep_its_volumes(self) -> None:
        command, sent = self._removed(0)

        self.assertEqual(command, ('docker', 'compose', '-p', 'shop-staging', 'down', '--remove-orphans'))
        self.assertEqual(sent, [{'type': 'environment_removed', 'name': 'shop-staging', 'ok': True, 'error': ''}])

    def test_should_take_a_branchs_volumes_and_folder_with_it_when_purged(self) -> None:
        with tempfile.TemporaryDirectory() as deploys:
            folder = Path(deploys) / 'shop-staging'
            (folder / 'data').mkdir(parents=True)

            command, sent = self._removed(0, folder=folder)

            self.assertEqual(command, ('docker', 'compose', '-p', 'shop-staging', 'down', '--remove-orphans', '--volumes'))
            self.assertFalse(folder.exists())
            self.assertTrue(sent[0]['ok'])

    def test_should_remove_a_purged_stacks_volumes_once_its_services_are_gone(self) -> None:
        with tempfile.TemporaryDirectory() as deploys:
            commands, sent = self._run_all(0, is_stack=True, folder=Path(deploys) / 'shop-staging')

        self.assertEqual(commands, [
            ('docker', 'stack', 'rm', '--detach=false', 'shop-staging'),
            ('docker', 'volume', 'ls', '-q', '--filter', 'label=com.docker.stack.namespace=shop-staging'),
            ('docker', 'volume', 'rm', 'shop-staging_db'),
        ])
        self.assertTrue(sent[0]['ok'])

    def test_should_say_why_it_could_not(self) -> None:
        _, sent = self._removed(1, b'Cannot connect to the Docker daemon')

        self.assertEqual((sent[0]['ok'], sent[0]['error']), (False, 'Cannot connect to the Docker daemon'))

    def test_should_refuse_a_name_that_is_not_a_projects(self) -> None:
        outbox = Outbox()

        Deploys(Path('/nowhere'), outbox, mock.Mock(), mock.Mock(), mock.Mock()).handle({'type': 'environment_remove', 'name': '../etc'})

        self.assertEqual(_drain(outbox)[0]['ok'], False)

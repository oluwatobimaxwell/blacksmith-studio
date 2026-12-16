"""The commands a project's people allowed, run on the server: output sent masked, and how each ended."""

from __future__ import annotations

import asyncio
import tempfile
from pathlib import Path
from unittest import mock

from django.test import SimpleTestCase

from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.server_commands import ServerCommands


class CommandTestCase(SimpleTestCase):
    def setUp(self) -> None:
        self.deploys = Path(tempfile.mkdtemp())
        (self.deploys / 'shop' / 'source').mkdir(parents=True)
        (self.deploys / 'shop' / 'source' / 'compose.yml').write_text('services: {}\n')

    def _run(self, **message) -> list[dict]:
        outbox = Outbox()

        async def run() -> None:
            commands = ServerCommands(self.deploys, outbox)
            commands.handle({'id': 'c1', 'name': 'shop', 'compose_file': 'compose.yml', 'seconds': 5, **message})
            commands.handle({'id': 'c1', 'name': 'shop', 'compose_file': 'compose.yml', 'command': 'echo again'})
            while not any(each['type'] == 'command_done' for each in outbox._items):
                await asyncio.sleep(0.05)

        asyncio.run(asyncio.wait_for(run(), 10))
        return list(outbox._items)


class ServerCommandTests(CommandTestCase):
    def test_should_run_beside_the_project_with_compose_pointed_at_it_and_secrets_masked(self) -> None:
        sent = self._run(command='echo "$COMPOSE_PROJECT_NAME $(basename "$PWD") sk-123456"; exit 3', masked=['sk-123456'])

        lines = [line for each in sent if each['type'] == 'command_output' for line in each['lines']]
        self.assertEqual(lines, ['shop source ••••••'])
        self.assertEqual(sent[-1], {'type': 'command_done', 'id': 'c1', 'exit_code': 3, 'timed_out': False, 'error': ''})

    def test_should_stop_a_command_that_runs_too_long(self) -> None:
        sent = self._run(command='sleep 30', seconds=0.3)

        self.assertTrue(sent[-1]['timed_out'])

    def test_should_refuse_a_project_name_that_is_not_one(self) -> None:
        sent = self._run(command='echo hi', name='../etc')

        self.assertEqual(sent[-1]['error'], 'This server could not read the command.')


class CommandInAServiceTests(CommandTestCase):
    def _in(self, stack: str) -> list[dict]:
        real = asyncio.create_subprocess_exec

        async def spawn(*command, **kwargs):
            if command[:2] == ('docker', 'inspect'):
                return mock.Mock(returncode=0, communicate=mock.AsyncMock(return_value=(f'{stack}\n'.encode(), b'')))
            return await real('echo', *command, **kwargs)

        with mock.patch('asyncio.create_subprocess_exec', side_effect=spawn):
            return self._run(command='python manage.py migrate', container='shop_web.1.abc')

    def test_should_run_inside_the_container_named_of_the_project_stack(self) -> None:
        sent = self._in('shop')

        lines = [line for each in sent if each['type'] == 'command_output' for line in each['lines']]
        self.assertEqual(lines, ['docker exec shop_web.1.abc sh -c python manage.py migrate'])
        self.assertEqual(sent[-1]['exit_code'], 0)

    def test_should_refuse_a_container_of_another_project(self) -> None:
        sent = self._in('other')

        self.assertEqual(sent[-1]['error'], 'That container is not part of the project any more, so the command did not run.')

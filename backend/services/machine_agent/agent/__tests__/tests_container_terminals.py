"""A shell in a project's container: only that project's running ones, streamed both ways, and said when it ends."""

from __future__ import annotations

import asyncio
import base64
import socket

from django.test import SimpleTestCase

from services.machine_agent.agent.container_terminals import ContainerTerminals
from services.machine_agent.agent.outbox import Outbox


class FakeApi:
    """Docker's low-level API, with the shell's end of its socket kept for the test to play the shell."""

    def __init__(self, labels: dict, running: bool = True) -> None:
        self.labels = labels
        self.running = running
        self.shell, self.runner = socket.socketpair()
        self.shell.settimeout(2)
        self.resized: list[tuple[int, int]] = []

    def inspect_container(self, name: str) -> dict:
        return {'Id': f'id-{name}', 'Config': {'Labels': self.labels}, 'State': {'Running': self.running}}

    def exec_create(self, container: str, command: list, **kwargs) -> dict:
        return {'Id': 'exec-1'}

    def exec_start(self, exec_id: str, **kwargs):
        return self.runner

    def exec_resize(self, exec_id: str, height: int, width: int) -> None:
        self.resized.append((width, height))

    def exec_inspect(self, exec_id: str) -> dict:
        return {'ExitCode': 0}


class FakeDocker:
    def __init__(self, api: FakeApi) -> None:
        self.api = api


def sent_of(outbox: Outbox, kind: str) -> list[dict]:
    return [each for each in outbox._items if each['type'] == kind]


class ContainerTerminalTests(SimpleTestCase):
    def _session(self, api: FakeApi, script) -> Outbox:
        outbox = Outbox()

        async def run() -> None:
            terminals = ContainerTerminals(FakeDocker(api), outbox)
            terminals.handle({'type': 'terminal_open', 'id': 't1', 'project': 'shop', 'container': 'shop-web-1', 'cols': 100, 'rows': 30})
            while not (sent_of(outbox, 'terminal_ready') or sent_of(outbox, 'terminal_exit')):
                await asyncio.sleep(0.01)
            await script(terminals)
            while not sent_of(outbox, 'terminal_exit'):
                await asyncio.sleep(0.01)

        asyncio.run(asyncio.wait_for(run(), 5))
        return outbox

    def test_should_stream_what_is_typed_in_and_what_the_shell_prints_out(self) -> None:
        api = FakeApi({'com.docker.compose.project': 'shop'})

        async def script(terminals: ContainerTerminals) -> None:
            terminals.handle({'type': 'terminal_input', 'id': 't1', 'data': base64.b64encode(b'ls\n').decode()})
            await asyncio.sleep(0.05)
            self.assertEqual(api.shell.recv(100), b'ls\n')
            api.shell.sendall(b'app.py\r\n')
            await asyncio.sleep(0.1)
            terminals.handle({'type': 'terminal_close', 'id': 't1'})

        outbox = self._session(api, script)

        printed = b''.join(base64.b64decode(each['data']) for each in sent_of(outbox, 'terminal_output'))
        self.assertEqual(printed, b'app.py\r\n')
        self.assertEqual(api.resized, [(100, 30)])
        self.assertEqual(sent_of(outbox, 'terminal_exit')[0]['code'], 0)

    def test_should_refuse_a_container_of_another_project(self) -> None:
        api = FakeApi({'com.docker.compose.project': 'other'})

        async def script(terminals: ContainerTerminals) -> None:
            return None

        outbox = self._session(api, script)

        self.assertEqual(sent_of(outbox, 'terminal_ready'), [])
        self.assertEqual(sent_of(outbox, 'terminal_exit')[0]['error'], "That container is not one of this project's.")

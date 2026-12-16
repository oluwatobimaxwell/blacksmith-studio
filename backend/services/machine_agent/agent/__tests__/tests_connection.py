"""The connection staying up and talking: a slow or failing report skipped, a message the agent cannot handle let go,
a dead sender ending the connection so it is made again; and the watchdog ending a stuck agent."""

from __future__ import annotations

import asyncio
import json
from unittest import mock

from django.test import SimpleTestCase

from services.machine_agent.agent import connection as connection_module
from services.machine_agent.agent.connection import Connection
from services.machine_agent.agent.loop_watchdog import LoopWatchdog
from services.machine_agent.agent.outbox import Outbox


class FakeSocket:
    """A websocket that hands over `incoming` one by one, then waits until closed, and keeps what is sent."""

    def __init__(self, incoming: list[str], fail_sends: bool = False) -> None:
        self._incoming = list(incoming)
        self.sent: list[dict] = []
        self.fail_sends = fail_sends
        self.closed = asyncio.Event()

    async def __aenter__(self):
        return self

    async def __aexit__(self, *exc):
        self.closed.set()

    def __aiter__(self):
        return self

    async def __anext__(self):
        if self._incoming:
            await asyncio.sleep(0)
            return self._incoming.pop(0)
        await self.closed.wait()
        raise StopAsyncIteration

    async def send(self, raw: str) -> None:
        message = json.loads(raw)
        if self.fail_sends and message.get('type') != 'report':
            raise ConnectionResetError('gone')
        self.sent.append(message)


def connection(report, received, outbox: Outbox | None = None) -> Connection:
    return Connection('wss://example.test/agent', 'secret', report, every=0.01, outbox=outbox or Outbox(), received=received)


async def run_for(coroutine, seconds: float) -> None:
    try:
        await asyncio.wait_for(coroutine, seconds)
    except asyncio.TimeoutError:
        pass


class ConnectionTests(SimpleTestCase):
    def test_should_skip_a_report_that_fails_and_send_the_next(self) -> None:
        socket = FakeSocket([])
        calls = iter([RuntimeError('docker is slow'), {'usage': {'load': 1.0}}])

        def report(full: bool) -> dict:
            answer = next(calls, {'usage': {}})
            if isinstance(answer, Exception):
                raise answer
            return answer

        with mock.patch.object(connection_module.websockets, 'connect', return_value=socket):
            asyncio.run(run_for(connection(report, lambda message: None)._once(), 0.2))

        self.assertEqual(socket.sent[0], {'type': 'report', 'usage': {'load': 1.0}})

    def test_should_connect_again_once_reports_keep_failing_rather_than_stay_silent(self) -> None:
        socket = FakeSocket([])

        def report(full: bool) -> dict:
            raise RuntimeError('docker is down')

        with mock.patch.object(connection_module.websockets, 'connect', return_value=socket):
            with self.assertRaises(ConnectionError):
                asyncio.run(asyncio.wait_for(connection(report, lambda message: None)._once(), 2))

        self.assertEqual(socket.sent, [])

    def test_should_let_go_of_a_message_it_cannot_handle_and_read_the_next(self) -> None:
        socket = FakeSocket(['not json', json.dumps({'type': 'boom'}), json.dumps({'type': 'deploy', 'id': 'd1'})])
        handled: list[str] = []

        def received(message: dict) -> None:
            if message['type'] == 'boom':
                raise ValueError('bad message')
            handled.append(message['type'])

        with mock.patch.object(connection_module.websockets, 'connect', return_value=socket):
            asyncio.run(run_for(connection(lambda full: {}, received)._once(), 0.2))

        self.assertEqual(handled, ['deploy'])

    def test_should_end_the_connection_when_sending_fails_keeping_what_it_was_sending(self) -> None:
        socket = FakeSocket([], fail_sends=True)

        async def scenario() -> Outbox:
            outbox = Outbox()
            outbox.put({'type': 'deploy_log', 'line': 'building'})
            with mock.patch.object(connection_module.websockets, 'connect', return_value=socket):
                with self.assertRaises(ConnectionResetError):
                    await asyncio.wait_for(connection(lambda full: {}, lambda message: None, outbox)._once(), 1)
            return outbox

        outbox = asyncio.run(scenario())

        self.assertEqual(asyncio.run(asyncio.wait_for(outbox.take(), 1)), {'type': 'deploy_log', 'line': 'building'})


class LoopWatchdogTests(SimpleTestCase):
    def test_should_end_the_agent_once_its_loop_stops_beating_past_the_limit(self) -> None:
        now = [0.0]
        ended: list[int] = []
        watchdog = LoopWatchdog(stall_seconds=180, clock=lambda: now[0], end=ended.append)
        watchdog.beat()

        now[0] = 170
        self.assertFalse(watchdog.is_stalled())
        now[0] = 181
        self.assertTrue(watchdog.is_stalled())

        watchdog.beat()
        self.assertFalse(watchdog.is_stalled())

    def test_should_end_the_process_from_its_own_thread_when_the_loop_is_held(self) -> None:
        ended: list[int] = []
        watchdog = LoopWatchdog(stall_seconds=0.2, beat_seconds=0.05, end=ended.append)

        async def held() -> None:
            watchdog.start(asyncio.get_running_loop())
            await asyncio.sleep(0.1)
            import time
            time.sleep(0.6)  # holds the loop, as a call that never returns would

        asyncio.run(held())
        watchdog.stop()

        self.assertEqual(ended, [1])

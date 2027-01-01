"""A persistent session: message after message, each reply billed, ended by
waiting too long or by being told to."""

from __future__ import annotations

import asyncio
from types import SimpleNamespace
from unittest import mock

from django.test import SimpleTestCase

from services.claude_code.server.events import HEARTBEAT, READY, REPLY_END, SUGGESTION, WORKING
from services.claude_code.server.persistent_session import PersistentSession
from services.claude_code.server.sessions import Session


class StubbornClient:
    """A reply that never stops, interrupted or not: a command that never exits."""

    def __init__(self) -> None:
        self.inner = FakeClient()
        self.inner._block = True

    def __getattr__(self, name):
        return getattr(self.inner, name)

    async def __aenter__(self):
        return self

    async def __aexit__(self, *exc):
        return False

    async def interrupt(self) -> None:
        self.inner.interrupts += 1


class AssistantMessage(SimpleNamespace):
    pass


class ResultMessage(SimpleNamespace):
    pass


class FakeQuery:
    """The session's messages as the CLI writes them, before the SDK parses them."""

    def __init__(self) -> None:
        self._waiting: asyncio.Queue = asyncio.Queue()

    def put(self, message) -> None:
        self._waiting.put_nowait(message)

    async def receive_messages(self):
        while True:
            yield await self._waiting.get()


class FakeClient:
    """Answers each query with one message of text that cost 10 tokens in, then its result, held while `_block` is
    set; and then `suggestion`, when it has one."""

    def __init__(self, options=None) -> None:
        self.queries: list[str] = []
        self.interrupts = 0
        self.modes: list[str] = []
        self.suggestion = ''
        #: How many replies in a row the provider refuses, busy.
        self.refusals = 0
        self._block = False
        self._query = FakeQuery()
        self._replies: list[asyncio.Task] = []

    async def __aenter__(self):
        return self

    async def __aexit__(self, *exc):
        return False

    async def query(self, prompt) -> None:
        self.queries.append(prompt if isinstance(prompt, str) else [turn async for turn in prompt])
        self._replies.append(asyncio.create_task(self._reply(len(self.queries))))

    async def set_permission_mode(self, mode: str) -> None:
        self.modes.append(mode)

    async def interrupt(self) -> None:
        self.interrupts += 1
        self._block = False

    async def _reply(self, n: int) -> None:
        self._query.put(AssistantMessage(
            content=[SimpleNamespace(text=f'reply {n}')], usage={'input_tokens': 10}, message_id=f'm{n}', model='m',
        ))
        while self._block:
            await asyncio.sleep(0.01)
        if self.refusals:
            self.refusals -= 1
            self._query.put(ResultMessage(result='API Error: 529 {"type":"overloaded_error"}', is_error=True))
        else:
            self._query.put(ResultMessage())
        if self.suggestion:
            self._query.put({'type': 'prompt_suggestion', 'suggestion': self.suggestion})


def _run(script, client: FakeClient, *, idle: float = 0.2):
    events: list = []

    async def go():
        session = Session(asyncio.get_running_loop())
        runner = PersistentSession(options=None, prompt='first', session=session, emit=events.append)
        task = asyncio.create_task(runner.run())
        await script(session)
        return await task

    sdk = SimpleNamespace(ClaudeSDKClient=lambda options: client, ResultError=type('ResultError', (Exception,), {}))
    # The SDK's parse is its own business: the fake's messages are already what it would make of them.
    parser = SimpleNamespace(parse_message=lambda data: data)
    modules = {'claude_agent_sdk': sdk, 'claude_agent_sdk._internal': SimpleNamespace(), 'claude_agent_sdk._internal.message_parser': parser}
    with mock.patch.dict('sys.modules', modules), \
            mock.patch('services.claude_code.server.persistent_session.config') as config:
        config.timeout_seconds, config.idle_seconds, config.heartbeat_seconds = 5, idle, 0.05
        config.end_grace_seconds = 0.1
        outcome = asyncio.run(go())
    return outcome, [event.kind for event in events], events


class PersistentSessionTests(SimpleTestCase):
    def test_should_answer_message_after_message_in_one_session(self) -> None:
        client = FakeClient()

        async def script(session):
            await asyncio.sleep(0.1)
            session.put('second')
            await asyncio.sleep(0.1)
            session.end()

        outcome, kinds, _ = _run(script, client, idle=5)

        self.assertEqual(client.queries, ['first', 'second'])
        self.assertEqual(kinds.count(WORKING), 2)
        self.assertEqual(kinds.count(REPLY_END), 2)
        self.assertIn(READY, kinds)
        self.assertEqual(outcome.usage, [])

    def test_should_pass_on_what_claude_code_suggests_sending_next_after_the_reply(self) -> None:
        client = FakeClient()
        client.suggestion = '  Add a test for the --shout flag  '

        async def script(session):
            await asyncio.sleep(0.1)
            session.end()

        _, kinds, events = _run(script, client, idle=5)

        self.assertEqual([event.detail['text'] for event in events if event.kind == SUGGESTION], ['Add a test for the --shout flag'])
        self.assertLess(kinds.index(REPLY_END), kinds.index(SUGGESTION))

    def test_should_plan_a_message_that_asks_for_it_and_leave_plan_mode_after(self) -> None:
        client = FakeClient()

        async def script(session):
            await asyncio.sleep(0.1)
            session.put('/plan the login page')
            await asyncio.sleep(0.1)
            session.put('build it')
            await asyncio.sleep(0.1)
            session.end()

        _, _, events = _run(script, client, idle=5)

        self.assertEqual(client.queries, ['first', 'the login page', 'build it'])
        self.assertEqual(client.modes, ['plan', 'default'])
        self.assertEqual([event.detail['on'] for event in events if event.kind == 'planning'], [True, False])

    @mock.patch.object(PersistentSession, 'RETRY_WAITS', (0.01, 0.01))
    def test_should_ask_again_past_a_busy_provider_in_the_same_reply(self) -> None:
        client = FakeClient()
        client.refusals = 1

        async def script(session):
            await asyncio.sleep(0.2)
            session.end()

        with self.assertLogs('services.claude_code.server', 'WARNING'):
            _, kinds, events = _run(script, client, idle=5)

        self.assertEqual(client.queries, ['first', PersistentSession.CARRY_ON])
        self.assertEqual(kinds.count(REPLY_END), 1)
        self.assertEqual([event.detail['refused'] for event in events if event.kind == READY], [False])

    @mock.patch.object(PersistentSession, 'RETRY_WAITS', (0.01, 0.01))
    def test_should_say_the_reply_was_refused_once_the_provider_keeps_refusing(self) -> None:
        client = FakeClient()
        client.refusals = 5

        async def script(session):
            await asyncio.sleep(0.3)
            session.end()

        with self.assertLogs('services.claude_code.server', 'WARNING'):
            _, _, events = _run(script, client, idle=5)

        self.assertEqual(client.queries, ['first', PersistentSession.CARRY_ON, PersistentSession.CARRY_ON])
        self.assertEqual([event.detail['refused'] for event in events if event.kind == READY], [True])

    def test_should_bill_each_reply_on_its_own(self) -> None:
        client = FakeClient()

        async def script(session):
            await asyncio.sleep(0.1)
            session.put('second')
            await asyncio.sleep(0.1)
            session.end()

        _, _, events = _run(script, client, idle=5)

        bills = [event.detail['usage'] for event in events if event.kind == REPLY_END]
        self.assertEqual([bill[0]['input_tokens'] for bill in bills], [10, 10])

    def test_should_say_it_is_still_there_while_it_waits_and_end_when_nothing_is_said(self) -> None:
        async def script(session):
            await asyncio.sleep(0)

        _, kinds, _ = _run(script, FakeClient(), idle=0.2)

        self.assertIn(HEARTBEAT, kinds)
        self.assertEqual(kinds[-1], HEARTBEAT)

    def test_should_say_how_often_it_beats_with_every_beat(self) -> None:
        async def script(session):
            await asyncio.sleep(0)

        _, _, events = _run(script, FakeClient(), idle=0.2)

        self.assertEqual({event.detail.get('every') for event in events if event.kind == HEARTBEAT}, {0.05})

    def test_should_send_what_was_written_during_a_reply_together_after_it(self) -> None:
        client = FakeClient()
        client._block = True

        async def script(session):
            session.put('one')
            session.put('two')
            await asyncio.sleep(0.05)
            client._block = False
            await asyncio.sleep(0.1)
            session.end()

        _run(script, client, idle=5)

        self.assertEqual(client.queries, ['first', 'one\n\ntwo'])

    def test_should_send_a_message_with_a_picture_as_its_blocks_with_what_came_with_it(self) -> None:
        client = FakeClient()
        client._block = True
        picture = {'type': 'image', 'source': {'type': 'url', 'url': 'https://api/p'}}

        async def script(session):
            session.put('one')
            session.put([{'type': 'text', 'text': 'see this'}, picture])
            await asyncio.sleep(0.05)
            client._block = False
            await asyncio.sleep(0.1)
            session.end()

        _run(script, client, idle=5)

        [turn] = client.queries[1]
        self.assertEqual(
            turn['message']['content'], [{'type': 'text', 'text': 'one'}, {'type': 'text', 'text': 'see this'}, picture],
        )

    def test_should_interrupt_a_reply_and_keep_the_session(self) -> None:
        client = FakeClient()
        client._block = True

        async def script(session):
            await asyncio.sleep(0.05)
            session.interrupt()
            await asyncio.sleep(0.05)
            session.put('carry on differently')
            await asyncio.sleep(0.1)
            session.end()

        _run(script, client, idle=5)

        self.assertEqual(client.interrupts, 1)
        self.assertEqual(client.queries, ['first', 'carry on differently'])

    def test_should_say_it_is_still_there_while_it_replies(self) -> None:
        client = FakeClient()
        client._block = True

        async def script(session):
            await asyncio.sleep(0.2)
            client._block = False
            await asyncio.sleep(0.05)
            session.end()

        _, kinds, _ = _run(script, client, idle=5)

        self.assertIn(HEARTBEAT, kinds[: kinds.index(REPLY_END)])

    def test_should_stop_the_reply_when_told_to_end_mid_reply(self) -> None:
        client = FakeClient()
        client._block = True

        async def script(session):
            await asyncio.sleep(0.05)
            session.end()

        _, kinds, _ = _run(script, client, idle=5)

        self.assertEqual(client.interrupts, 1)
        self.assertEqual(kinds.count(REPLY_END), 1)
        self.assertEqual(client.queries, ['first'])

    def test_should_cut_a_reply_short_that_will_not_stop_when_told_to_end(self) -> None:
        client = StubbornClient()

        async def script(session):
            await asyncio.sleep(0.05)
            session.end()

        _, kinds, _ = _run(script, client, idle=5)

        self.assertEqual(client.inner.interrupts, 1)
        self.assertEqual(kinds.count(REPLY_END), 1)
        self.assertEqual(kinds[-1], REPLY_END)

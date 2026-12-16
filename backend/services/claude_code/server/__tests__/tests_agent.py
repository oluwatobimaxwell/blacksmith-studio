"""Tests for how a run ends.

The sidecar ships in this repo and has no runner of its own, so its one
branch that decides whether a run is reported or thrown away is tested
from here. `claude_agent_sdk` is not installed in the backend image —
it belongs to the sidecar — so the one symbol this branch needs is
stubbed in.
"""

from __future__ import annotations

import sys
import types
from typing import Any
from unittest.mock import patch

from django.test import SimpleTestCase


class _ResultError(Exception):
    """Stands in for the SDK's, which carries the same attribute."""

    def __init__(self, subtype: str) -> None:
        super().__init__(f'Claude Code returned an error result: {subtype}')
        self.subtype = subtype


def _sdk_stub() -> types.ModuleType:
    module = types.ModuleType('claude_agent_sdk')
    module.ResultError = _ResultError  # type: ignore[attr-defined]
    return module


class ResultMessage:  # noqa: N801 — the SDK's name, matched on purpose
    """`AgentEvent.of` dispatches on the class name the SDK uses, so a
    stand-in has to carry it."""

    def __init__(self, **fields: Any) -> None:
        self.__dict__.update(fields)


def _result_message(text: str) -> Any:
    """What the CLI emits before it exits — including on a run that ran
    out of turns, which is why the answer is recoverable at all."""
    return ResultMessage(
        result=text,
        structured_output=None,
        is_error=True,
        num_turns=48,
        duration_ms=263_300,
        total_cost_usd=1.167,
        model_usage={
            'deepseek-v4-pro': {
                'inputTokens': 900,
                'outputTokens': 120,
                'costUSD': 1.167,
            },
        },
    )


async def _stream(*messages: Any, raises: Exception | None = None):
    for message in messages:
        yield message
    if raises is not None:
        raise raises


class ConsumeTests(SimpleTestCase):
    def setUp(self) -> None:
        patcher = patch.dict(sys.modules, {'claude_agent_sdk': _sdk_stub()})
        patcher.start()
        self.addCleanup(patcher.stop)

    def _consume(self, stream) -> Any:
        import asyncio

        from services.claude_code.server.agent import ClaudeCodeAgent
        from services.claude_code.server.config import config

        return asyncio.run(
            ClaudeCodeAgent._consume(stream, [], config.read_mode),
        )

    def test_should_keep_the_answer_of_a_run_that_finished(self) -> None:
        outcome = self._consume(_stream(_result_message('done')))

        self.assertEqual(outcome.text, 'done')
        self.assertIsNone(outcome.stopped)

    def test_should_keep_what_a_truncated_run_produced(self) -> None:
        """The CLI reports the result and *then* exits non-zero. The
        exit used to propagate, throwing away a result already in
        hand."""
        outcome = self._consume(_stream(
            _result_message('I had got as far as the selectors.'),
            raises=_ResultError('error_max_turns'),
        ))

        self.assertEqual(outcome.text, 'I had got as far as the selectors.')
        self.assertEqual(outcome.stopped, 'max_turns')

    def test_should_keep_the_bill_of_a_truncated_run(self) -> None:
        """The reason this is not simply an error: it cost real money,
        and a caller handed nothing cannot meter it."""
        outcome = self._consume(_stream(
            _result_message('partial'),
            raises=_ResultError('error_max_turns'),
        ))

        self.assertEqual(outcome.cost_usd, 1.167)
        self.assertEqual(
            [entry['model'] for entry in outcome.usage], ['deepseek-v4-pro'],
        )

    def test_should_let_any_other_failure_through(self) -> None:
        """`error_during_execution`, a lost connection, a bad
        credential — those are faults, and the handler turns them into
        a 500 with the reason on it. Swallowing them here would report
        a broken sidecar as an empty answer."""
        with self.assertRaises(_ResultError):
            self._consume(_stream(
                _result_message('x'),
                raises=_ResultError('error_during_execution'),
            ))


class UsageFallbackTests(SimpleTestCase):
    def test_should_attribute_a_breakdownless_total_to_the_main_model(
        self,
    ) -> None:
        """Some of it may really be the subagent tier, and the dearer
        rate can overcharge those tokens — but an entry with no model
        cannot be priced at all, and runs went out metered and free
        that way."""
        from services.claude_code.server.config import config
        from services.claude_code.server.events import AgentEvent

        message = ResultMessage(
            result='x', structured_output=None, is_error=False,
            num_turns=3, duration_ms=100, total_cost_usd=0.2,
            model_usage=None,
            usage={'input_tokens': 10, 'output_tokens': 2},
        )

        event = AgentEvent._from_result(message)

        self.assertEqual(event.detail['usage'], [{
            'model': config.MODEL,
            'input_tokens': 10,
            'output_tokens': 2,
            'cached_input_tokens': 0,
            'cache_creation_input_tokens': 0,
        }])


class AssistantMessage:  # noqa: N801 — the SDK's name, matched on purpose
    def __init__(self, **fields: Any) -> None:
        self.content = []
        self.__dict__.update(fields)


def _call(message_id: str, model: str = 'deepseek-v4-pro', tokens: int = 100) -> AssistantMessage:
    return AssistantMessage(
        message_id=message_id, model=model,
        usage={'input_tokens': tokens, 'output_tokens': 10, 'cache_read_input_tokens': 5},
    )


class RunningUsageTests(SimpleTestCase):
    """What a run has used so far, for a run that never reaches its bill."""

    def _usage(self):
        from services.claude_code.server.running_usage import RunningUsage

        return RunningUsage()

    def test_should_total_each_model_apart(self) -> None:
        usage = self._usage()
        for message in (_call('a'), _call('b'), _call('c', model='deepseek-v4-flash', tokens=7)):
            usage.add(message)

        totals = {entry['model']: entry for entry in usage.entries()}
        self.assertEqual(totals['deepseek-v4-pro']['input_tokens'], 200)
        self.assertEqual(totals['deepseek-v4-pro']['cached_input_tokens'], 10)
        self.assertEqual(totals['deepseek-v4-flash']['input_tokens'], 7)

    def test_should_count_one_call_once_however_many_messages_carry_it(self) -> None:
        """The CLI can send one API call as a message per content block,
        each with the same usage."""
        usage = self._usage()

        self.assertTrue(usage.add(_call('a')))
        self.assertFalse(usage.add(_call('a')))

        self.assertEqual(usage.entries()[0]['input_tokens'], 100)

    def test_should_ignore_anything_but_an_assistant_message(self) -> None:
        self.assertFalse(self._usage().add(_result_message('done')))


class RunningUsageEventTests(SimpleTestCase):
    def setUp(self) -> None:
        patcher = patch.dict(sys.modules, {'claude_agent_sdk': _sdk_stub()})
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_should_send_the_total_on_as_the_run_goes(self) -> None:
        import asyncio

        from services.claude_code.server.agent import ClaudeCodeAgent
        from services.claude_code.server.config import config

        sent: list = []
        sink = type('Sink', (), {'emit': lambda self, event: sent.append(event)})()
        asyncio.run(ClaudeCodeAgent._consume(
            _stream(_call('a'), _call('b')), [sink], config.write_mode,
        ))

        totals = [event.detail['usage'][0]['input_tokens'] for event in sent if event.kind == 'usage']
        self.assertEqual(totals, [100, 200])


class _HungUp:
    def emit(self, event: Any) -> None:
        raise BrokenPipeError('the caller hung up')


class CloseRunTests(SimpleTestCase):
    """How a run is put away, whatever the caller did in the meantime."""

    def _close(self, sinks: list, *, log: Any = None) -> tuple[Any, Any]:
        import asyncio
        from unittest.mock import AsyncMock

        from services.claude_code.server.agent import ClaudeCodeAgent
        from services.claude_code.server.sessions import Session, Sessions

        kept = AsyncMock()

        async def close() -> Any:
            session = Session(asyncio.get_running_loop())
            Sessions.add(session)
            await ClaudeCodeAgent._close_run(follower=None, log=log, sinks=sinks, session=session, kept=kept)
            return session

        session = asyncio.run(close())
        return session, kept

    def _log_with_output(self) -> Any:
        import subprocess
        import tempfile
        from pathlib import Path

        from services.claude_code.server.command_log import CommandLog

        log = CommandLog(root=Path(tempfile.mkdtemp()))
        subprocess.run(['bash', '-c', log.wrap('echo last words', 'toolu_1')], capture_output=True, timeout=10)
        return log

    def test_should_close_the_session_and_keep_it_after_the_caller_hangs_up(self) -> None:
        from services.claude_code.server.sessions import Sessions

        heard: list = []
        listening = type('Sink', (), {'emit': lambda self, event: heard.append(event)})()

        session, kept = self._close([_HungUp(), listening], log=self._log_with_output())

        self.assertIsNone(Sessions.get(session.id))
        self.assertTrue(session.is_closed)
        kept.close.assert_awaited_once()
        self.assertEqual([event.detail['text'] for event in heard], ['last words\n'])

    def test_should_keep_the_session_when_the_command_output_cannot_be_sent(self) -> None:
        from unittest.mock import Mock

        from services.claude_code.server.sessions import Sessions

        log = Mock()
        log.close.side_effect = OSError('gone')

        session, kept = self._close([], log=log)

        self.assertIsNone(Sessions.get(session.id))
        kept.close.assert_awaited_once()

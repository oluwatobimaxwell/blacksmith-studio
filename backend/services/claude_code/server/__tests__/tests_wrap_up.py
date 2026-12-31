"""A run cut off at its budget is asked once more for the answer it owes; a caller may size the budget to the job."""

from __future__ import annotations

import asyncio
import sys
import types
from dataclasses import dataclass, field
from typing import Any
from unittest.mock import patch

from django.test import SimpleTestCase

from services.claude_code.server.config import config
from services.claude_code.server.outcome import MAX_TURNS, Outcome


@dataclass
class _Options:
    output_format: Any = None
    resume: str | None = None
    session_id: str | None = 'grant-1'
    allowed_tools: list = field(default_factory=lambda: ['Read', 'Grep'])
    max_turns: int = 32


class BudgetTests(SimpleTestCase):
    def test_should_give_a_reading_run_the_budget_its_caller_sized(self) -> None:
        mode = config.read_mode.with_turns(50)

        self.assertEqual(mode.max_turns, 50)
        self.assertIn('about 50 steps', mode.system_prompt)

    def test_should_keep_an_asked_budget_within_the_ceiling_and_never_below_the_mode(self) -> None:
        self.assertEqual(config.read_mode.with_turns(500).max_turns, config.READ_TURNS_CEILING)
        self.assertIs(config.read_mode.with_turns(4), config.read_mode)
        self.assertIs(config.read_mode.with_turns(None), config.read_mode)

    def test_should_not_let_a_caller_raise_a_writing_run(self) -> None:
        self.assertEqual(config.write_mode.with_turns(90).max_turns, config.write_mode.max_turns)


class WrapUpTests(SimpleTestCase):
    def setUp(self) -> None:
        module = types.ModuleType('claude_agent_sdk')
        module.query = lambda *, prompt, options: ('wrap-up', prompt, options)  # type: ignore[attr-defined]
        patcher = patch.dict(sys.modules, {'claude_agent_sdk': module})
        patcher.start()
        self.addCleanup(patcher.stop)

    def _answered(self, first: Outcome, after: Outcome | None, options: _Options) -> tuple[Outcome, list]:
        from services.claude_code.server.agent import ClaudeCodeAgent

        calls: list = []

        async def consume(stream, sinks, mode, tasks=None, on_turn_end=None):
            calls.append(stream)
            return first if len(calls) == 1 else after

        with patch.object(ClaudeCodeAgent, '_consume', staticmethod(consume)):
            outcome = asyncio.run(ClaudeCodeAgent._answered('run', [], config.read_mode, options, on_turn_end=None))
        return outcome, calls

    def test_should_ask_a_cut_off_run_for_its_answer_in_the_same_session_with_nothing_to_read(self) -> None:
        cut = Outcome(text='still reading', usage=[{'model': 'm', 'input_tokens': 9}], cost_usd=1.0,
                      stopped=MAX_TURNS, session_id='cli-7')
        answer = Outcome(text='', structured={'verdict': 'approve'}, usage=[{'model': 'm', 'input_tokens': 2}],
                         cost_usd=0.1)

        outcome, calls = self._answered(cut, answer, _Options(output_format={'type': 'json_schema'}))

        _, prompt, options = calls[1]
        self.assertIn('Do not read, search or run anything more', prompt)
        self.assertEqual((options.resume, options.session_id, options.allowed_tools), ('cli-7', None, []))
        self.assertEqual(options.max_turns, config.WRAP_UP_TURNS)
        self.assertEqual(outcome.structured, {'verdict': 'approve'})
        self.assertIsNone(outcome.stopped)
        self.assertEqual(len(outcome.usage), 2)
        self.assertAlmostEqual(outcome.cost_usd, 1.1)

    def test_should_leave_a_run_that_owes_no_structured_answer_as_it_ended(self) -> None:
        cut = Outcome(text='partial', stopped=MAX_TURNS, session_id='cli-7')

        outcome, calls = self._answered(cut, None, _Options(output_format=None))

        self.assertIs(outcome, cut)
        self.assertEqual(len(calls), 1)

    def test_should_say_it_stopped_when_the_last_turn_still_gave_no_answer(self) -> None:
        cut = Outcome(text='reading', stopped=MAX_TURNS, session_id='cli-7')

        outcome, _ = self._answered(cut, Outcome(text='sorry'), _Options(output_format={'type': 'json_schema'}))

        self.assertEqual(outcome.stopped, MAX_TURNS)
        self.assertIsNone(outcome.structured)

"""Testing the work is drawn as cards: the cases written, the preview tried, a case marked, with what each answered."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.command_outputs import CommandOutputs
from services.claude_code.server.events import TOOL_RESULT, AgentEvent


def _call(name, payload):
    block = type('ToolUseBlock', (), {'id': 'tu-1', 'name': name, 'input': payload})()
    return next(iter(AgentEvent._from_blocks([block])))


class TestingCardTests(SimpleTestCase):
    def test_should_carry_the_titles_of_the_cases_written_without_their_steps(self) -> None:
        event = _call('mcp__blacksmith__save_test_cases', {'cases': [{'title': 'Count shows', 'steps': 'Open jobs' * 50}]})

        self.assertEqual(event.detail['testing'], {'tool': 'save_test_cases', 'titles': ['Count shows']})

    def test_should_carry_no_steps_taken_on_the_preview(self) -> None:
        event = _call('mcp__blacksmith__use_preview', {'steps': [{'do': 'go', 'target': '/jobs'}]})

        self.assertEqual(event.detail['testing'], {'tool': 'use_preview', 'port': None, 'case_id': ''})

    def test_should_carry_the_sandbox_port_the_app_was_opened_on(self) -> None:
        event = _call('mcp__blacksmith__use_preview', {'steps': [], 'port': 5173})

        self.assertEqual(event.detail['testing']['port'], 5173)

    def test_should_carry_the_test_case_the_preview_was_tried_for(self) -> None:
        event = _call('mcp__blacksmith__use_preview', {'steps': [], 'case_id': 'c1'})

        self.assertEqual(event.detail['testing']['case_id'], 'c1')

    def test_should_carry_the_case_marked_with_its_result_and_note(self) -> None:
        event = _call('mcp__blacksmith__mark_test_case', {'case_id': 'c-1', 'result': 'failed', 'note': 'No count', 'screenshots': ['u-1']})

        self.assertEqual(event.detail['testing'], {'tool': 'mark_test_case', 'case_id': 'c-1', 'result': 'failed', 'note': 'No count'})

    def test_should_keep_what_the_preview_answered_for_its_card(self) -> None:
        outputs = CommandOutputs()
        outputs.shape(_call('mcp__blacksmith__use_preview', {'steps': []}))

        answered = outputs.shape(AgentEvent(TOOL_RESULT, id='tu-1', output='At https://x.test/jobs.'))

        self.assertEqual(answered.detail['output'], 'At https://x.test/jobs.')

    def test_should_draw_no_card_for_reading_the_cases(self) -> None:
        self.assertNotIn('testing', _call('mcp__blacksmith__read_test_cases', {}).detail)

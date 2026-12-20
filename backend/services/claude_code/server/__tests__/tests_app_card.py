"""A Studio app the agent makes or opens is drawn on the app's card, with what the call answered kept."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.command_outputs import CommandOutputs
from services.claude_code.server.events import TOOL_RESULT, AgentEvent


def _call(name, payload):
    block = type('ToolUseBlock', (), {'id': 'tu-1', 'name': name, 'input': payload})()
    return next(iter(AgentEvent._from_blocks([block])))


class AppCardTests(SimpleTestCase):
    def test_should_carry_an_app_made_as_its_card(self) -> None:
        event = _call('mcp__blacksmith__start_app', {'name': 'Savings', 'id': 'acme.savings'})

        self.assertEqual(event.detail['app'], {'tool': 'start_app', 'id': 'acme.savings', 'name': 'Savings'})

    def test_should_carry_an_app_opened_as_its_card(self) -> None:
        event = _call('mcp__blacksmith__open_app', {'id': 'acme.savings'})

        self.assertEqual(event.detail['app'], {'tool': 'open_app', 'id': 'acme.savings', 'name': ''})

    def test_should_keep_what_making_an_app_answered_for_its_card(self) -> None:
        outputs = CommandOutputs()
        outputs.shape(_call('mcp__blacksmith__start_app', {'name': 'Savings', 'id': 'acme.savings'}))

        answered = outputs.shape(AgentEvent(TOOL_RESULT, id='tu-1', output='An app already has that id.'))

        self.assertEqual(answered.detail['output'], 'An app already has that id.')

    def test_should_draw_no_card_for_suggesting_ids(self) -> None:
        self.assertNotIn('app', _call('mcp__blacksmith__suggest_app_id', {'names': ['Savings']}).detail)

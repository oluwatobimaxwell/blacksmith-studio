"""Working a Flow ticket is kept as the ticket and what of it the call wrote or moved to, never the text written."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.events import AgentEvent


def _call(name, payload):
    block = type('ToolUseBlock', (), {'id': 'tu-1', 'name': name, 'input': payload})()
    return next(iter(AgentEvent._from_blocks([block])))


class FlowCardTests(SimpleTestCase):
    def test_should_keep_the_part_written_without_its_text(self) -> None:
        event = _call('mcp__blacksmith__write_ticket_draft', {'task_id': 't-1', 'part': 'intent', 'text': 'Why.'})

        self.assertEqual(
            event.detail['flow'], {'tool': 'write_ticket_draft', 'task_id': 't-1', 'part': 'intent', 'status': ''}
        )

    def test_should_keep_the_stage_a_ticket_was_moved_to(self) -> None:
        event = _call('mcp__blacksmith__set_task_status', {'task_id': 't-1', 'status': 'specs'})

        self.assertEqual(event.detail['flow']['status'], 'specs')

    def test_should_keep_nothing_for_reading_a_ticket(self) -> None:
        self.assertNotIn('flow', _call('mcp__blacksmith__get_task', {'task_id': 't-1'}).detail)

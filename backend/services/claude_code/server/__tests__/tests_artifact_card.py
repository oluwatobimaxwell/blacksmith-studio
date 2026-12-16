"""An artifact the agent writes is drawn as a card: which artifact, never its body, with what it answered kept."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.command_outputs import CommandOutputs
from services.claude_code.server.events import TOOL_RESULT, AgentEvent


def _call(name, payload):
    block = type('ToolUseBlock', (), {'id': 'tu-1', 'name': name, 'input': payload})()
    return next(iter(AgentEvent._from_blocks([block])))


class ArtifactCardTests(SimpleTestCase):
    def test_should_carry_a_written_artifact_as_its_card_without_the_body(self) -> None:
        event = _call('mcp__blacksmith__write_document', {'title': 'Booking rules', 'body': '## Rules\n' * 500, 'summary': 'x'})

        self.assertEqual(event.detail['artefact'], {'tool': 'write_document', 'title': 'Booking rules', 'document_id': ''})

    def test_should_name_the_artifact_a_change_is_to(self) -> None:
        event = _call('mcp__blacksmith__update_document', {'document_id': 'd-1', 'summary': 'Shorter'})

        self.assertEqual(event.detail['artefact'], {'tool': 'update_document', 'title': '', 'document_id': 'd-1'})

    def test_should_carry_a_page_as_its_card_without_its_html(self) -> None:
        event = _call('mcp__blacksmith__write_page', {'title': 'Rota', 'html': '<h1>Rota</h1>' * 500})

        self.assertEqual(event.detail['artefact'], {'tool': 'write_page', 'title': 'Rota', 'document_id': ''})

    def test_should_name_the_page_a_change_is_to(self) -> None:
        event = _call('mcp__blacksmith__write_page', {'document_id': 'd-2', 'upload_id': 'u-1'})

        self.assertEqual(event.detail['artefact'], {'tool': 'write_page', 'title': '', 'document_id': 'd-2'})

    def test_should_carry_a_whiteboard_as_its_card_without_its_mermaid(self) -> None:
        event = _call('mcp__blacksmith__write_whiteboard', {'title': 'Flow', 'mermaid': 'flowchart LR\n  A --> B'})

        self.assertEqual(event.detail['artefact'], {'tool': 'write_whiteboard', 'title': 'Flow', 'document_id': ''})

    def test_should_keep_what_a_write_answered_for_its_card(self) -> None:
        outputs = CommandOutputs()
        outputs.shape(_call('mcp__blacksmith__write_document', {'title': 'Booking rules', 'body': '## Rules'}))

        answered = outputs.shape(AgentEvent(TOOL_RESULT, id='tu-1', output='Added Booking rules (d-9) to Docs.'))

        self.assertEqual(answered.detail['output'], 'Added Booking rules (d-9) to Docs.')

    def test_should_draw_no_card_for_reading_one(self) -> None:
        self.assertNotIn('artefact', _call('mcp__blacksmith__read_document', {'document_id': 'd-1'}).detail)

"""What the agent does to the project's security findings is kept with the findings it acted on, never its note."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.events import AgentEvent


def _call(name, payload):
    block = type('ToolUseBlock', (), {'id': 'tu-1', 'name': name, 'input': payload})()
    return next(iter(AgentEvent._from_blocks([block])))


class SecurityCardTests(SimpleTestCase):
    def test_should_keep_the_findings_muted_without_the_note(self) -> None:
        event = _call('mcp__blacksmith__mute_security_findings', {'finding_ids': ['f-1', 'f-2'], 'note': 'Test fixture only'})

        self.assertEqual(event.detail['security'], {'tool': 'mute_security_findings', 'finding_ids': ['f-1', 'f-2']})

    def test_should_keep_the_findings_a_fix_ticket_was_written_for(self) -> None:
        event = _call('mcp__blacksmith__write_fix_ticket', {'finding_ids': ['f-3']})

        self.assertEqual(event.detail['security'], {'tool': 'write_fix_ticket', 'finding_ids': ['f-3']})

    def test_should_keep_nothing_for_reading_them(self) -> None:
        self.assertNotIn('security', _call('mcp__blacksmith__security_findings', {}).detail)

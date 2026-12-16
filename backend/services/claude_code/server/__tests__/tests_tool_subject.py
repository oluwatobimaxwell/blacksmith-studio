"""What a tool call is about, read off its arguments rather than parsed back out of its summary."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.events import AgentEvent


def _event(payload):
    block = type('ToolUseBlock', (), {'id': 'tu-1', 'name': 'mcp__deepwiki__read_wiki_structure', 'input': payload})()
    return next(iter(AgentEvent._from_blocks([block])))


class ToolSubjectTests(SimpleTestCase):
    def test_should_take_the_first_worded_argument_whatever_its_name(self) -> None:
        self.assertEqual(_event({'limit': 5, 'repoName': 'modelcontextprotocol/python-sdk'}).detail['subject'], 'modelcontextprotocol/python-sdk')

    def test_should_keep_a_long_argument_to_one_short_line(self) -> None:
        subject = _event({'query': 'why\nis login ' + 'slow ' * 200}).detail['subject']

        self.assertNotIn('\n', subject)
        self.assertTrue(subject.endswith('…'))

    def test_should_be_empty_for_a_call_with_nothing_worded(self) -> None:
        self.assertEqual(_event({'limit': 5}).detail['subject'], '')

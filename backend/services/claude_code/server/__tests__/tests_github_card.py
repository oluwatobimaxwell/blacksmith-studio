"""GitHub refused the developer's access: the agent's call to reconnect it is kept as the card to show them."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.events import AgentEvent


def _call(name, payload):
    block = type('ToolUseBlock', (), {'id': 'tu-1', 'name': name, 'input': payload})()
    return next(iter(AgentEvent._from_blocks([block])))


class GithubCardTests(SimpleTestCase):
    def test_should_keep_the_call_to_reconnect_github_as_its_card(self) -> None:
        event = _call('mcp__blacksmith__reconnect_github', {})

        self.assertEqual(event.detail['github'], {'tool': 'reconnect_github'})

    def test_should_keep_nothing_for_another_github_tool(self) -> None:
        self.assertNotIn('github', _call('mcp__blacksmith__read_pr_status', {'pr_number': 3}).detail)

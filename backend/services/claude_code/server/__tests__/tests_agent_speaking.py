"""Only the agent's own messages are what it said: the CLI's user-side messages carry tool results and nothing more."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.events import TEXT, TOOL_RESULT, AgentEvent


def _text(text: str):
    return type('TextBlock', (), {'text': text})()


def _result():
    return type('ToolResultBlock', (), {'tool_use_id': 'tu-1', 'content': 'ok', 'is_error': False})()


def _message(name: str, content):
    return type(name, (), {'content': content})()


class AgentSpeakingTests(SimpleTestCase):
    def test_should_take_an_assistant_message_text_as_what_the_agent_said(self) -> None:
        events = list(AgentEvent.of(_message('AssistantMessage', [_text('Leaving the install to CI.')])))

        self.assertEqual([event.kind for event in events], [TEXT])

    def test_should_not_take_a_skill_loaded_on_the_user_side_as_the_agent_speaking(self) -> None:
        content = [_result(), _text('Base directory for this skill: /srv/services/claude_code/plugin/skills/create-pr')]

        events = list(AgentEvent.of(_message('UserMessage', content)))

        self.assertEqual([event.kind for event in events], [TOOL_RESULT])

    def test_should_say_nothing_for_a_user_message_that_is_plain_text(self) -> None:
        self.assertEqual(list(AgentEvent.of(_message('UserMessage', 'make a PR'))), [])

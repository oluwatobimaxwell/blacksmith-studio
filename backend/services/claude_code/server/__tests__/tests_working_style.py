"""The developer's working style, as it reaches a session's system prompt."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.unattended import Unattended
from services.claude_code.server.working_style import WorkingStyle


class WorkingStyleTests(SimpleTestCase):
    def test_should_add_nothing_for_the_usual_way_of_working(self) -> None:
        self.assertEqual(WorkingStyle.prompt('build'), '')

    def test_should_add_the_teaching_rules_for_teach(self) -> None:
        self.assertIn('learn by building this with you', WorkingStyle.prompt('teach'))

    def test_should_add_why_notes_for_explain(self) -> None:
        self.assertIn('"Why:" note', WorkingStyle.prompt('explain'))

    def test_should_know_only_the_three_styles(self) -> None:
        self.assertTrue(all(WorkingStyle.is_known(style) for style in ('build', 'explain', 'teach')))
        self.assertFalse(WorkingStyle.is_known('magic'))
        self.assertFalse(WorkingStyle.is_known(None))


class UnattendedTests(SimpleTestCase):
    def test_should_tell_the_agent_to_decide_in_place_of_the_working_style(self) -> None:
        said = Unattended.prompt(True, 'teach')

        self.assertIn('Never ask a question', said)
        self.assertNotIn('learn by building this with you', said)

    def test_should_keep_the_working_style_in_a_chat_a_person_reads(self) -> None:
        self.assertEqual(Unattended.prompt(False, 'teach'), WorkingStyle.prompt('teach'))


class AskEventTests(SimpleTestCase):
    """The tool call that asks the developer carries its question whole; no other does."""

    def _event(self, name: str):
        from services.claude_code.server.events import AgentEvent

        block = type('ToolUseBlock', (), {'id': 'tu-1', 'name': name, 'input': {'questions': [{'question': 'Which one?'}]}})()
        return next(iter(AgentEvent._from_blocks([block])))

    def test_should_carry_the_question_whole(self) -> None:
        event = self._event('AskUserQuestion')

        self.assertEqual(event.detail['ask'], {'questions': [{'question': 'Which one?'}]})

    def test_should_not_carry_another_tools_input(self) -> None:
        self.assertNotIn('ask', self._event('Read').detail)

    def test_should_ask_through_the_tool_when_teaching(self) -> None:
        self.assertIn('ask with `AskUserQuestion`', WorkingStyle.prompt('teach'))

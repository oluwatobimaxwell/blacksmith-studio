"""A reply's prompt suggestion is said after the reply, and never one an earlier reply left behind."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.held_suggestion import HeldSuggestion


class HeldSuggestionTests(SimpleTestCase):
    def setUp(self) -> None:
        self.events: list = []
        self.suggestion = HeldSuggestion(self.events.append)

    @property
    def said(self) -> list[str]:
        return [event.detail['text'] for event in self.events]

    def test_should_say_one_that_comes_between_replies_at_once(self) -> None:
        self.suggestion.offer('Run the tests')

        self.assertEqual(self.said, ['Run the tests'])

    def test_should_hold_one_that_comes_after_the_result_until_the_reply_ends(self) -> None:
        self.suggestion.replying()
        self.suggestion.answered()
        self.suggestion.offer('Run the tests')
        self.assertEqual(self.said, [])

        self.suggestion.ended()

        self.assertEqual(self.said, ['Run the tests'])

    def test_should_drop_one_that_comes_during_a_reply_before_its_result(self) -> None:
        self.suggestion.replying()
        self.suggestion.offer('Run the tests')
        self.suggestion.answered()
        self.suggestion.ended()

        self.assertEqual(self.said, [])

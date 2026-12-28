"""A studio tool's answer to the code session: words, or words with a picture as JSON of its own type."""

from __future__ import annotations

import json

from django.test import SimpleTestCase

from studio.agent.session.session_answer import SessionAnswer
from studio.agent.tools.base import ToolImage, ToolResult


class SessionAnswerTests(SimpleTestCase):
    def test_should_send_words_as_plain_text(self) -> None:
        response = SessionAnswer.of(ToolResult.said('Saved.'))

        self.assertEqual((response.status_code, response.content), (200, b'Saved.\n'))

    def test_should_send_a_picture_with_its_words_as_json_of_its_own_type(self) -> None:
        response = SessionAnswer.of(ToolResult.shown('The board.', ToolImage.png(b'png')))

        self.assertEqual(response['Content-Type'], SessionAnswer.SHOWN)
        self.assertEqual(
            json.loads(response.content),
            {'text': 'The board.', 'image': {'type': 'image', 'media_type': 'image/png', 'data': 'cG5n'}},
        )

    def test_should_send_the_fields_a_card_reads_with_a_picture(self) -> None:
        response = SessionAnswer.of(ToolResult.shown('At /jobs.', ToolImage.png(b'png'), address='/jobs', shot='s1'))

        answer = json.loads(response.content)
        self.assertEqual([answer['text'], answer['address'], answer['shot']], ['At /jobs.', '/jobs', 's1'])

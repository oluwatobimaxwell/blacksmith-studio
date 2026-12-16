"""An app tool's answer as the agent reads it: words, and the picture an answer comes with."""

from __future__ import annotations

import json

from django.test import SimpleTestCase

from services.claude_code.server.tool_content import ToolContent

SHOWN = 'application/vnd.blacksmith.shown+json'


class ToolContentTests(SimpleTestCase):
    def test_should_give_plain_words_as_one_text_block(self) -> None:
        self.assertEqual(ToolContent.blocks('Saved.', 'text/plain'), [{'type': 'text', 'text': 'Saved.'}])

    def test_should_give_a_picture_answer_as_its_words_and_an_image(self) -> None:
        answer = json.dumps(
            {'text': 'The board.', 'image': {'type': 'image', 'media_type': 'image/png', 'data': 'cG5n'}}
        )

        self.assertEqual(
            ToolContent.blocks(answer, f'{SHOWN}; charset=utf-8'),
            [{'type': 'text', 'text': 'The board.'}, {'type': 'image', 'data': 'cG5n', 'mimeType': 'image/png'}],
        )

    def test_should_keep_a_broken_picture_answer_as_words(self) -> None:
        self.assertEqual(ToolContent.blocks('not json', SHOWN), [{'type': 'text', 'text': 'not json'}])

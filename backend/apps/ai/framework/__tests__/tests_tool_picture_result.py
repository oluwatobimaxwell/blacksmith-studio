"""A tool result with a picture reaches the model as its words and an image block."""

from __future__ import annotations

import json

from django.test import SimpleTestCase

from apps.ai.framework.runner.tool_dispatcher import ToolDispatcher


class ToolPictureResultTests(SimpleTestCase):
    def test_should_give_a_picture_result_as_its_words_and_an_image(self) -> None:
        result = {
            'ok': True,
            'text': 'The board.',
            'image': {'type': 'image', 'media_type': 'image/png', 'data': 'cG5n'},
        }

        blocks = ToolDispatcher._serialize_result(result)

        self.assertEqual(json.loads(blocks[0]['text']), {'ok': True, 'text': 'The board.'})
        self.assertEqual(
            blocks[1], {'type': 'image', 'source': {'type': 'base64', 'media_type': 'image/png', 'data': 'cG5n'}}
        )

    def test_should_give_any_other_result_as_json(self) -> None:
        self.assertEqual(ToolDispatcher._serialize_result({'ok': True}), '{"ok": true}')

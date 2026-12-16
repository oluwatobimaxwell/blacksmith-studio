"""One message to the agent: its text, or its text with the pictures sent with it."""

from __future__ import annotations

import asyncio

from django.test import SimpleTestCase

from services.claude_code.server.turn_content import TurnContent

PICTURE = {'type': 'image', 'source': {'type': 'url', 'url': 'https://api/p'}}


class TurnContentTests(SimpleTestCase):
    def test_should_keep_a_message_without_pictures_as_its_text(self) -> None:
        self.assertEqual(TurnContent.of('Hi', []), 'Hi')
        self.assertEqual(TurnContent.prompt('Hi'), 'Hi')

    def test_should_put_the_pictures_after_the_text(self) -> None:
        self.assertEqual(TurnContent.of('See', ['https://api/p']), [{'type': 'text', 'text': 'See'}, PICTURE])

    def test_should_join_texts_as_text_and_anything_with_a_picture_as_blocks(self) -> None:
        self.assertEqual(TurnContent.joined(['one', 'two']), 'one\n\ntwo')
        self.assertEqual(
            TurnContent.joined(['one', [PICTURE]]), [{'type': 'text', 'text': 'one'}, PICTURE],
        )

    def test_should_give_the_sdk_a_message_with_pictures_as_one_turn(self) -> None:
        async def turns():
            return [turn async for turn in TurnContent.prompt([PICTURE])]

        [turn] = asyncio.run(turns())

        self.assertEqual((turn['type'], turn['message']), ('user', {'role': 'user', 'content': [PICTURE]}))

    def test_should_shape_each_turn_as_the_sdk_reads_it(self) -> None:
        turn = TurnContent.turn('Hi')

        self.assertEqual(turn['type'], 'user')
        self.assertEqual(turn['message'], {'role': 'user', 'content': 'Hi'})

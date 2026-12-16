"""A session that can be written to while it runs: what its prompt
stream passes on, and when it lets the run end."""

from __future__ import annotations

import asyncio

from django.test import SimpleTestCase

from services.claude_code.server.prompt_stream import PromptStream
from services.claude_code.server.sessions import Session, Sessions


def _texts(turns: list[dict]) -> list[str]:
    return [turn['message']['content'] for turn in turns]


class PromptStreamTests(SimpleTestCase):
    def _run(self, script):
        return asyncio.run(script())

    def test_should_end_when_the_first_turn_ends_with_nothing_said(self) -> None:
        async def script():
            session = Session(asyncio.get_running_loop())
            stream = PromptStream('Write the endpoint.', session)
            turns = []
            async for turn in stream:
                turns.append(turn)
                stream.turn_ended()
            return turns, session

        turns, session = self._run(script)

        self.assertEqual(_texts(turns), ['Write the endpoint.'])
        self.assertTrue(session.is_closed)

    def test_should_pass_on_what_is_said_while_it_works(self) -> None:
        async def script():
            session = Session(asyncio.get_running_loop())
            stream = PromptStream('Write the endpoint.', session)
            turns = []
            async for turn in stream:
                turns.append(turn)
                if len(turns) == 1:
                    session.put('Keep it in the router.')
                    await asyncio.sleep(0)
                else:
                    stream.turn_ended()
            return turns

        self.assertEqual(_texts(self._run(script)), ['Write the endpoint.', 'Keep it in the router.'])

    def test_should_refuse_what_arrives_after_it_closed(self) -> None:
        async def script():
            session = Session(asyncio.get_running_loop())
            session.close()
            return session.put('Too late')

        self.assertFalse(self._run(script))


class SessionsTests(SimpleTestCase):
    def test_should_find_an_open_session_and_forget_it_once_removed(self) -> None:
        loop = asyncio.new_event_loop()
        try:
            session = Session(loop)
            Sessions.add(session)
            self.assertIs(Sessions.get(session.id), session)

            Sessions.remove(session)

            self.assertIsNone(Sessions.get(session.id))
            self.assertTrue(session.is_closed)
        finally:
            loop.close()

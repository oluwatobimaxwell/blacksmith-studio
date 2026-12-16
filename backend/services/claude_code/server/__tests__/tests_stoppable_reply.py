import asyncio

from django.test import SimpleTestCase

from services.claude_code.server.outcome import INTERRUPTED, Outcome
from services.claude_code.server.sessions import Session
from services.claude_code.server.stoppable_reply import StoppableReply


class StoppableReplyTests(SimpleTestCase):
    def test_should_answer_with_the_reply_when_nobody_stops_it(self) -> None:
        async def go() -> Outcome:
            async def reply() -> Outcome:
                return Outcome(text='done')

            return await StoppableReply.run(reply(), Session(asyncio.get_running_loop()))

        self.assertEqual(asyncio.run(go()).text, 'done')

    def test_should_cut_the_reply_short_once_its_session_is_interrupted(self) -> None:
        cut = []

        async def go() -> Outcome:
            session = Session(asyncio.get_running_loop())

            async def reply() -> Outcome:
                try:
                    await asyncio.sleep(60)
                except asyncio.CancelledError:
                    cut.append(True)
                    raise
                return Outcome(text='never')

            asyncio.get_running_loop().call_later(0.01, session.interrupt)
            return await StoppableReply.run(reply(), session)

        outcome = asyncio.run(go())

        self.assertEqual(outcome.stopped, INTERRUPTED)
        self.assertEqual(cut, [True])

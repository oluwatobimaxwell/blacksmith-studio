"""Questions the agent asks with `AskUserQuestion`: waited on inside its reply, answered from the page or by a message,
refused where nobody can answer, and never held against the reply's time."""

from __future__ import annotations

import asyncio
from types import SimpleNamespace
from unittest import mock

from django.test import SimpleTestCase

from services.claude_code.server.answer_taken import AnswerTaken
from services.claude_code.server.events import ANSWERED
from services.claude_code.server.handler import ClaudeCodeHandler
from services.claude_code.server.open_questions import OpenQuestions
from services.claude_code.server.question_answer import QuestionAnswer
from services.claude_code.server.question_gate import QuestionGate
from services.claude_code.server.refusal import Refusal
from services.claude_code.server.reply_limit import ReplyLimit
from services.claude_code.server.sessions import Sessions
from services.claude_code.server.__tests__.permission_fakes import Asking, from_another_thread, in_loop, until_open


ASKED = {
    'questions': [
        {'question': 'Which colour?', 'header': 'Colour', 'multiSelect': False,
         'options': [{'label': 'Red', 'description': 'Warm.'}, {'label': 'Blue', 'description': 'Calm.'}]},
        {'question': 'Which toppings?', 'header': 'Toppings', 'multiSelect': True,
         'options': [{'label': 'Cheese', 'description': ''}, {'label': 'Ham', 'description': ''}]},
    ],
}


def _gate(asking: Asking) -> QuestionGate:
    return QuestionGate(asking.session.questions, asking.events.append)


class QuestionGateTests(SimpleTestCase):
    def test_should_wait_for_the_answer_and_go_on_with_it_in_the_tool_input(self) -> None:
        answer = QuestionAnswer(
            answers={'Which colour?': 'Blue', 'Which toppings?': 'Cheese, Ham'},
            annotations={'Which colour?': {'notes': 'Keep it subtle.'}},
        )

        async def script(asking: Asking):
            call = asyncio.create_task(_gate(asking)('AskUserQuestion', ASKED, SimpleNamespace(tool_use_id='q-1')))
            await until_open(asking.session)
            from_another_thread(lambda: asking.session.questions.answer('q-1', {'answers': answer.answers, 'annotations': answer.annotations}))
            return await call, asking.events

        result, events = in_loop(script)

        self.assertEqual(result.updated_input, {**ASKED, 'answers': answer.answers, 'annotations': answer.annotations})
        self.assertEqual((events[0].kind, events[0].detail['id'], events[0].detail['answers']), (ANSWERED, 'q-1', answer.answers))

    def test_should_take_a_message_written_meanwhile_as_the_answer_to_every_question(self) -> None:
        async def script(asking: Asking):
            call = asyncio.create_task(_gate(asking)('AskUserQuestion', ASKED, SimpleNamespace(tool_use_id='q-1')))
            await until_open(asking.session)
            taken = asking.session.put('Green, and no ham')
            return taken, await call, asking.session.has_waiting()

        taken, result, queued = in_loop(script)

        self.assertTrue(taken)
        self.assertEqual(result.updated_input['answers'], {'Which colour?': 'Green, and no ham', 'Which toppings?': 'Green, and no ham'})
        self.assertFalse(queued)

    def test_should_answer_with_the_words_as_written_not_the_note_of_the_page_they_were_sent_from(self) -> None:
        async def script(asking: Asking):
            call = asyncio.create_task(_gate(asking)('AskUserQuestion', ASKED, SimpleNamespace(tool_use_id='q-1')))
            await until_open(asking.session)
            asking.session.put('(Sent from the codebase)\n\nGreen', said='Green')
            return await call

        result = in_loop(script)

        self.assertEqual(set(result.updated_input['answers'].values()), {'Green'})

    def test_should_refuse_with_the_reply_stopped_when_the_developer_stops_it(self) -> None:
        async def script(asking: Asking):
            call = asyncio.create_task(_gate(asking)('AskUserQuestion', ASKED, SimpleNamespace(tool_use_id='q-1')))
            await until_open(asking.session)
            asking.session.questions.withdraw(Refusal.stopped())
            return await call, asking.events

        result, events = in_loop(script)

        self.assertEqual((result.message, result.interrupt), (Refusal.STOPPED, True))
        self.assertTrue(events[0].detail['skipped'])

    def test_should_tell_the_agent_when_the_developer_skips_it(self) -> None:
        async def script(asking: Asking):
            call = asyncio.create_task(_gate(asking)('AskUserQuestion', ASKED, SimpleNamespace(tool_use_id='q-1')))
            await until_open(asking.session)
            asking.session.questions.answer('q-1', {'skip': True})
            return await call

        result = in_loop(script)

        self.assertEqual((result.message, result.interrupt), (QuestionAnswer.SKIPPED, False))

    def test_should_refuse_a_question_where_nobody_can_answer_it(self) -> None:
        async def script(asking: Asking):
            refused = await QuestionGate(None, asking.events.append)('AskUserQuestion', ASKED, SimpleNamespace(tool_use_id='q'))
            return refused, asking.events

        result, events = in_loop(script)

        self.assertEqual(result.message, QuestionGate.NO_ONE)
        self.assertEqual([(event.kind, event.detail) for event in events], [(ANSWERED, {'id': 'q', 'skipped': True})])

    def test_should_refuse_every_other_tool_that_reaches_it_and_plan_mode(self) -> None:
        async def script(asking: Asking):
            gate = _gate(asking)
            return (
                await gate('WebFetch', {'url': 'x'}, SimpleNamespace(tool_use_id='t')),
                await gate('ExitPlanMode', {}, SimpleNamespace(tool_use_id='p')),
            )

        web, plan = in_loop(script)

        self.assertEqual((web.message, plan.message), (QuestionGate.not_allowed('WebFetch'), QuestionGate.NO_PLAN))

    def test_should_not_take_an_answer_to_a_question_that_is_not_open(self) -> None:
        async def script(asking: Asking):
            return asking.session.questions.answer('q-9', {'answers': {'Which colour?': 'Red'}})

        self.assertEqual(in_loop(script), AnswerTaken.NOT_OPEN)


class QuestionAnswerTests(SimpleTestCase):
    def test_should_read_an_answer_a_skip_and_refuse_anything_else(self) -> None:
        answered = QuestionAnswer.parse({'answers': {'Which colour?': 'Red'}, 'annotations': {'Which colour?': {'notes': 'Bright.'}}})

        self.assertEqual((answered.answers, answered.annotations), ({'Which colour?': 'Red'}, {'Which colour?': {'notes': 'Bright.'}}))
        self.assertEqual(QuestionAnswer.parse({'skip': True}), Refusal(QuestionAnswer.SKIPPED))
        self.assertIsNone(QuestionAnswer.parse({'answers': {}}))
        self.assertIsNone(QuestionAnswer.parse({'answers': {'Which colour?': 3}}))


class ReplyLimitTests(SimpleTestCase):
    def test_should_leave_the_time_spent_waiting_on_the_developer_out_of_the_reply(self) -> None:
        now = [0.0]
        questions = OpenQuestions(mock.Mock(), clock=lambda: now[0])
        limit = ReplyLimit(60, questions, clock=lambda: now[0])
        questions._open['q'] = ({}, mock.Mock())
        questions._since = 10.0

        now[0] = 500.0
        self.assertFalse(limit.is_spent())
        self.assertEqual(limit.left(), ReplyLimit.WAITING_POLL_SECONDS)

        questions._open.clear()
        questions._waited, questions._since = 490.0, None
        self.assertEqual(limit.worked(), 10.0)
        self.assertEqual(limit.left(), 50.0)

        now[0] = 551.0
        self.assertTrue(limit.is_spent())


class AnswerRouteTests(SimpleTestCase):
    def setUp(self) -> None:
        self.session = mock.Mock()
        self.session.questions.answer.return_value = AnswerTaken.TAKEN
        sessions = mock.patch.object(Sessions, 'get', return_value=self.session)
        sessions.start()
        self.addCleanup(sessions.stop)

    def _send(self, payload: dict) -> list:
        handler = object.__new__(ClaudeCodeHandler)
        sent: list = []
        handler._body = lambda: payload
        handler._send = lambda status, body: sent.append((status, body))
        handler._answer()
        return sent

    def test_should_hand_the_answer_to_the_open_question(self) -> None:
        sent = self._send({'session': 's-1', 'question': 'q-1', 'answers': {'Which colour?': 'Red'}})

        self.assertEqual(sent, [(202, {'ok': True})])
        self.assertEqual(self.session.questions.answer.call_args.args[0], 'q-1')

    def test_should_refuse_a_bad_answer_and_one_no_question_waits_for(self) -> None:
        self.session.questions.answer.return_value = AnswerTaken.BAD
        bad = self._send({'session': 's-1', 'question': 'q-1', 'answers': 'Red'})
        self.session.questions.answer.return_value = AnswerTaken.NOT_OPEN
        closed = self._send({'session': 's-1', 'question': 'q-1', 'skip': True})

        self.assertEqual((bad[0][0], closed[0][0]), (400, 409))

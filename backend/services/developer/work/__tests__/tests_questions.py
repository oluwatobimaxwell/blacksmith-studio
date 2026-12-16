"""`Questions` — a watched run carries whatever schema and heading the caller names."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.developer.spend import Spend
from services.developer.work.questions import Questions
from services.developer.work.__tests__.work_double import CHECKOUT, FakeCheckout, work_double


class _Agent:
    def __init__(self) -> None:
        self.kwargs: dict = {}

    def watch(self, **kwargs):
        self.kwargs = kwargs
        yield {'kind': 'done', 'structured': None}


class WatchTests(SimpleTestCase):
    def setUp(self) -> None:
        self.agent = _Agent()
        self.questions = Questions(work_double(agent=self.agent))

    def test_should_pass_the_schema_and_heading_through(self) -> None:
        schema = {'type': 'object'}

        events = list(self.questions.watch('draw it', schema=schema, kind=Spend.DESIGN))

        self.assertEqual(events[-1]['kind'], 'done')
        self.assertEqual(self.agent.kwargs['prompt'], 'draw it')
        self.assertIs(self.agent.kwargs['schema'], schema)
        self.assertEqual(self.agent.kwargs['usage_kind'], Spend.DESIGN)
        self.assertEqual(self.agent.kwargs['cwd'], CHECKOUT)

    def test_should_bill_a_plain_watch_as_a_question(self) -> None:
        list(self.questions.watch('what is this'))

        self.assertIsNone(self.agent.kwargs['schema'])
        self.assertEqual(self.agent.kwargs['usage_kind'], Spend.QUESTION)

    def test_should_not_start_the_agent_over_a_held_checkout(self) -> None:
        questions = Questions(work_double(agent=self.agent, checkout=FakeCheckout(won=False)))

        self.assertEqual(list(questions.watch('what is this')), [])
        self.assertEqual(self.agent.kwargs, {})

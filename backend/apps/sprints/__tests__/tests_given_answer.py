"""The developer's answers on the teammate's cards, read back into the chat a later session is told."""

from __future__ import annotations

import json

from django.test import SimpleTestCase

from apps.sprints.services.task_work.given_answer import GivenAnswer


class GivenAnswerTests(SimpleTestCase):
    def test_should_read_answers_with_their_notes(self) -> None:
        line = json.dumps({
            'question': 'q-1',
            'answers': {'Which store?': 'Postgres', 'Cache?': 'No'},
            'annotations': {'Which store?': {'notes': 'We run it already.'}},
        })

        self.assertEqual(GivenAnswer.as_text(line), 'Which store? Postgres (We run it already.)\nCache? No')

    def test_should_read_a_plan_decided_and_a_skip(self) -> None:
        said = [GivenAnswer.as_text(json.dumps(each)) for each in ({'approved': True}, {'note': 'Smaller steps'}, {'skipped': True})]

        self.assertEqual(said, ['I approved your plan.', 'I sent your plan back: Smaller steps', 'I skipped your question.'])

    def test_should_keep_a_line_that_is_not_an_answer(self) -> None:
        self.assertEqual(GivenAnswer.as_text('not json'), 'not json')

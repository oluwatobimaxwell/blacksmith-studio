"""Answering a question the teammate is waiting on inside its reply."""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APITestCase

from apps.sprints.models import RunPhase, TaskRun, TaskRunState
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.task_work.run_answers import RunAnswers
from apps.sprints.__tests__.tests_task_run_stop import _seed


class ChatQuestionsTests(APITestCase):
    def setUp(self) -> None:
        self.user, _, _, self.task = _seed()
        self.client.force_authenticate(self.user)

    def _answer(self, body: dict, waiting: str = 'ask'):
        steps = [{'ref': 'q-1', 'kind': waiting}]
        with mock.patch('apps.sprints.services.task_work.run_trail_archive.RunTrailArchive.live', return_value=steps):
            return self.client.post(f'/api/tasks/{self.task.pk}/questions/q-1/answer/', body, format='json')

    def _replying(self) -> TaskRun:
        return TaskRun.objects.create(
            task=self.task, agent_slug='tunde', kind=TaskRunKind.TURN, state=TaskRunState.RUNNING,
            phase=RunPhase.WRITING,
        )

    def test_should_leave_the_answer_for_the_reply_waiting_on_it(self) -> None:
        run = self._replying()

        response = self._answer({'answers': {'Which one?': 'A'}, 'annotations': {'Which one?': {'notes': 'Quick.'}}})

        self.assertEqual(response.status_code, 202)
        self.assertEqual(
            RunAnswers(run.pk).waiting(),
            {'q-1': {'answers': {'Which one?': 'A'}, 'annotations': {'Which one?': {'notes': 'Quick.'}}}},
        )

    def test_should_take_a_skip(self) -> None:
        run = self._replying()

        self._answer({'skip': True})

        self.assertEqual(RunAnswers(run.pk).waiting(), {'q-1': {'skip': True}})

    def test_should_take_a_plan_approved_or_sent_back(self) -> None:
        run = self._replying()

        self._answer({'approve': True}, 'plan')
        approved = RunAnswers(run.pk).waiting()['q-1']
        self._answer({'note': ' Smaller steps '}, 'plan')

        self.assertEqual((approved, RunAnswers(run.pk).waiting()['q-1']), ({'approve': True}, {'note': 'Smaller steps'}))

    def test_should_refuse_an_empty_answer_and_one_with_no_reply_to_take_it(self) -> None:
        empty = self._answer({'answers': {}})
        idle = self._answer({'answers': {'Which one?': 'A'}})

        self.assertEqual((empty.status_code, idle.status_code), (400, 400))
        self.assertIn('Nothing is waiting', idle.json()['detail'])

    def test_should_refuse_an_answer_that_does_not_fit_the_call_waiting(self) -> None:
        self._replying()

        approval = self._answer({'approve': True}, 'ask')
        answers = self._answer({'answers': {'Which one?': 'A'}}, 'plan')
        gone = self._answer({'skip': True}, 'step')

        self.assertEqual((approval.status_code, answers.status_code, gone.status_code), (400, 400, 400))
        self.assertIn('does not fit', approval.json()['detail'])
        self.assertIn('Nothing is waiting', gone.json()['detail'])

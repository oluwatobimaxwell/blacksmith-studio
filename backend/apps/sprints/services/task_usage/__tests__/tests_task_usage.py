"""What a ticket's work used, added up from the usage rows its runs' model calls left."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.ai.models import LLMUsage
from apps.sprints.models import Task, TaskRun, TaskRunState, TaskRunUsage
from apps.sprints.utils.enums import TaskRunKind

from apps.sprints.services.__tests__._factories import seed_teammate_task, seed_user


class TaskUsageTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        self.client.force_authenticate(user=self.user)

    def _call(self, run: TaskRun, **tokens) -> None:
        row = LLMUsage.objects.create(provider='anthropic', model='claude-sonnet-5-5', kind='chat', project=self.project, **tokens)
        TaskRunUsage.objects.create(run=run, usage=row)

    def _run(self, kind=TaskRunKind.TURN) -> TaskRun:
        return TaskRun.objects.create(task=self.task, kind=kind, agent_slug='tunde', state=TaskRunState.SUCCEEDED)

    def test_should_add_up_each_run_and_the_whole_ticket(self) -> None:
        first, second = self._run(), self._run()
        self._call(first, input_tokens=1000, cached_input_tokens=4000, output_tokens=200, credits_charged=3)
        self._call(first, input_tokens=500, cache_creation_input_tokens=800, output_tokens=100, credits_charged=2)
        self._call(second, input_tokens=300, output_tokens=50, credits_charged=None)

        data = self.client.get(f'/api/tasks/{self.task.pk}/usage/').data

        self.assertEqual(data['total']['calls'], 3)
        self.assertEqual(data['total']['total_tokens'], 1000 + 4000 + 200 + 500 + 800 + 100 + 300 + 50)
        self.assertEqual(data['total']['credits'], 5)
        self.assertEqual([run['run_id'] for run in data['runs']], [str(second.pk), str(first.pk)])
        self.assertEqual(data['runs'][1]['totals']['cached_input_tokens'], 4000)

    def test_should_leave_out_runs_that_called_no_model_and_other_tickets_calls(self) -> None:
        self._run()
        other_task = Task.objects.create(sprint=self.task.sprint, title='Another ticket', code='ATL-8')
        other = TaskRun.objects.create(task=other_task, kind=TaskRunKind.TURN, agent_slug='tunde')
        row = LLMUsage.objects.create(provider='anthropic', model='x', kind='chat', input_tokens=9)
        TaskRunUsage.objects.create(run=other, usage=row)

        data = self.client.get(f'/api/tasks/{self.task.pk}/usage/').data

        self.assertEqual((data['total']['calls'], data['runs']), (0, []))

    def test_should_hide_the_ticket_from_somebody_outside_the_project(self) -> None:
        self.client.force_authenticate(user=seed_user(email='zed@example.com'))

        self.assertEqual(self.client.get(f'/api/tasks/{self.task.pk}/usage/').status_code, 404)

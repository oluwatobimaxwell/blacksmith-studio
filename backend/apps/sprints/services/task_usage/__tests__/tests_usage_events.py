"""A run's counted model call reaches its chat, once, so the usage shown climbs without anyone asking."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.ai.models import LLMUsage
from apps.sprints.models import TaskRun, TaskRunState
from apps.sprints.utils.enums import TaskRunKind
from services.developer.spend import Spend

from apps.sprints.services.__tests__._factories import seed_teammate_task

BUS = 'apps.sprints.services.task_usage.usage_events.RealtimeBus'


class UsageEventsTests(TestCase):
    def setUp(self) -> None:
        _, self.project, self.task = seed_teammate_task()
        self.run = TaskRun.objects.create(task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde', state=TaskRunState.RUNNING)

    def test_should_tell_the_chat_once_when_a_model_call_is_counted(self) -> None:
        usage = LLMUsage.objects.create(provider='anthropic', model='x', kind='chat', project=self.project, input_tokens=9)
        link = Spend.linking(self.run.pk)

        with mock.patch(BUS) as bus:
            link(usage)
            link(usage)

        bus.run_usage.publish.assert_called_once_with(self.project.pk, 'counted', task_id=str(self.task.pk))

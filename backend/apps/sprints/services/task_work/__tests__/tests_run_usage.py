"""What a ticket's run cost is read from the usage rows linked to it."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase, override_settings

from apps.ai.framework.models.settlement import UsageSettlement
from apps.ai.framework.models.usage import TokenLedger
from services.developer import ProjectSandboxDev
from services.developer.spend import Spend

from apps.sprints.models import TaskRun, TaskRunUsage
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.__tests__._factories import seed_teammate_task


class RunUsageTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        self.run = TaskRun.objects.create(task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde')
        charge = mock.patch.object(UsageSettlement, 'charge')
        charge.start()
        self.addCleanup(charge.stop)

    def _settle(self, spend: Spend):
        return UsageSettlement(ledger=TokenLedger()).settle(
            scope=spend.scope, kind=spend.kind, provider='deepseek', model='deepseek-v4-pro',
            input_tokens=1200, output_tokens=80,
        )

    def test_should_link_each_recorded_row_to_its_run(self) -> None:
        row = self._settle(Spend.on(self.project, user=self.user, kind=Spend.IMPLEMENT, run=self.run))

        self.assertEqual(list(self.run.usages.values_list('usage_id', flat=True)), [row.pk])

    def test_should_link_a_row_once(self) -> None:
        row = self._settle(Spend.on(self.project, user=self.user, kind=Spend.IMPLEMENT, run=self.run))

        Spend._link(self.run.pk, row)

        self.assertEqual(TaskRunUsage.objects.filter(usage=row).count(), 1)

    def test_should_leave_work_that_is_no_run_unlinked(self) -> None:
        self._settle(Spend.on(self.project, user=self.user, kind=Spend.QUESTION))

        self.assertFalse(TaskRunUsage.objects.exists())

    def test_should_link_what_the_developer_records_for_a_run(self) -> None:
        developer = ProjectSandboxDev(self.project, user=self.user, run=self.run)

        row = self._settle(developer._implementation._work.spend(Spend.QA))

        self.assertEqual(TaskRunUsage.objects.get(usage=row).run, self.run)

    def test_should_link_a_sandboxed_turns_usage(self) -> None:
        from apps.sprints.services.task_work.steps.turn_step import TurnStep

        with override_settings(AGENT_SANDBOXES_ENABLED=True):
            runner = TurnStep._runner(self.run, author='Tunde')
        row = self._settle(runner._spend)

        self.assertEqual(TaskRunUsage.objects.get(usage=row).run, self.run)

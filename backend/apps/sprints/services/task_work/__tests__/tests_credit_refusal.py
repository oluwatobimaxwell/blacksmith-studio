from unittest.mock import patch

from django.test import TestCase

from apps.billing.exceptions import QuotaCheckResult

from apps.sprints.models import TaskRun, TaskRunState
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.task_work.credit_refusal import NO_CREDIT, CreditRefusal

SHORTFALL = 'services.developer.spend.Spend.shortfall'


def _budget_spent() -> QuotaCheckResult:
    return QuotaCheckResult(
        allowed=False, metric='org_budget', current=500, limit=500,
        plan_slug='', period_kind='month',
    )


class CreditRefusalTests(TestCase):
    def setUp(self) -> None:
        _, _, task = seed_teammate_task()
        self.run = TaskRun.objects.create(task=task, kind=TaskRunKind.TURN, agent_slug='tunde')

    def test_should_fail_the_run_naming_the_limit_and_the_lever_that_moves_it(self) -> None:
        with patch(SHORTFALL, return_value=_budget_spent()):
            CreditRefusal(TaskRunService()).settle(self.run)

        self.run.refresh_from_db()
        self.assertEqual(self.run.state, TaskRunState.FAILED)
        self.assertEqual(self.run.blocked_action, 'edit_budget')
        self.assertIn('used all 500 credits', self.run.message)

    def test_should_offer_a_top_up_when_the_limit_has_moved_since(self) -> None:
        with patch(SHORTFALL, return_value=None):
            CreditRefusal(TaskRunService()).settle(self.run)

        self.run.refresh_from_db()
        self.assertEqual((self.run.message, self.run.blocked_action), (NO_CREDIT, 'top_up'))

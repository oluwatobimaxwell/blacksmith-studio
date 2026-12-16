"""`Spend` — who pays for a run.

The project's organisation pays. `user` is attribution, and on the
unattended paths there is nobody to attribute to, which must not stop
the bill from landing.
"""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from services.developer.spend import Spend


class SpendHeadingTests(SimpleTestCase):
    def test_should_bill_under_a_kind_the_ledger_knows(self) -> None:
        """A heading the ledger has no choice for fails `full_clean`
        and drops out of every breakdown keyed on the choices — the
        opposite of what a separate heading is for."""
        from apps.ai.models import LLMUsageKind

        for name in (
            'REVIEW', 'QUESTION', 'REPLY', 'PLAN', 'TICKET', 'DESIGN',
        ):
            self.assertIn(getattr(Spend, name), LLMUsageKind.values, name)


class SpendTests(SimpleTestCase):
    def test_should_bill_nobody_without_a_project(self) -> None:
        """The honest answer for a caller with no project, rather than
        a hole in the accounting."""
        spend = Spend.on(None, kind=Spend.REVIEW)

        self.assertIsNone(spend.scope)
        self.assertIsNone(spend.kwargs['usage_scope'])

    def test_should_scope_the_run_to_the_project(self) -> None:
        project = mock.Mock()
        with mock.patch(
            'apps.ai.framework.models.usage_scope.UsageScope',
        ) as scope:
            Spend.on(project, user=None, kind=Spend.REVIEW)

        scope.assert_called_once_with(user=None, project=project, on_usage=None, task_run_id=None)

    def test_should_spread_onto_an_agent_call(self) -> None:
        spend = Spend(scope='S', kind=Spend.QUESTION)

        self.assertEqual(
            spend.kwargs,
            {'usage_scope': 'S', 'usage_kind': 'codebase_question'},
        )

    def test_should_rebill_the_same_payer_under_another_heading(
        self,
    ) -> None:
        """A reply is not a review, even though the reviewer runs it."""
        under = Spend(scope='S', kind=Spend.REVIEW).under(Spend.REPLY)

        self.assertEqual(under.scope, 'S')
        self.assertEqual(under.kind, 'pr_reply')

    def test_should_afford_a_run_nobody_is_billed_for(self) -> None:
        self.assertTrue(Spend().afford())

    def test_should_ask_the_meter_before_a_billed_run(self) -> None:
        spend = Spend(
            scope=mock.Mock(user=None, project=mock.Mock()),
            kind=Spend.REVIEW,
        )
        with mock.patch(
            'apps.billing.services.AICreditMeterService',
        ) as meter:
            self.assertTrue(spend.afford())

        meter.return_value.precheck.assert_called_once()

    def test_should_refuse_when_the_payer_cannot_cover_it(self) -> None:
        from apps.billing.exceptions import QuotaExceeded

        spend = Spend(
            scope=mock.Mock(user=None, project=mock.Mock()),
            kind=Spend.REVIEW,
        )
        with mock.patch(
            'apps.billing.services.AICreditMeterService',
        ) as meter:
            meter.return_value.precheck.side_effect = QuotaExceeded(
                mock.Mock(),
            )
            self.assertFalse(spend.afford())

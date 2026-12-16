"""`UsageSettlement` — the row and the debit, together.

The gap it closes: before it, a one-shot call either wrote half of
this or wrote the row and quietly never charged. Two charging sites
existed in the whole codebase, both inside the chat turn.
"""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from apps.ai.framework.models.settlement import UsageSettlement

COUNTS = {
    'input_tokens': 1_000,
    'output_tokens': 200,
    'cached_input_tokens': 50_000,
    'cache_creation_input_tokens': 400,
}


_UNSET = object()


def _row(credits=12, **over):
    return mock.Mock(
        credits_charged=credits, input_tokens=1_000,
        output_tokens=200, model='claude-opus-4-6', **over,
    )


class SettlementTests(SimpleTestCase):
    def setUp(self) -> None:
        self.ledger = mock.Mock()
        self.ledger.record.return_value = _row()
        self.meter = mock.Mock()
        patcher = mock.patch(
            'apps.billing.services.AICreditMeterService', self.meter,
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def _settle(self, scope=_UNSET, **over):
        return UsageSettlement(ledger=self.ledger).settle(**{
            'scope': mock.Mock(
                user=None, project=mock.Mock(),
            ) if scope is _UNSET else scope,
            'kind': 'code_review',
            'provider': 'claude_code',
            'model': 'claude-opus-4-6',
            **COUNTS, **over,
        })

    def test_should_record_and_charge_in_one_step(self) -> None:
        self._settle()

        self.ledger.record.assert_called_once()
        self.meter.return_value.charge_with_spillover.assert_called_once()

    def test_should_charge_the_figure_the_row_carries(self) -> None:
        """The debit and the usage page have to agree, so the row is
        the source for both."""
        self._settle()

        (_, credits), _ = (
            self.meter.return_value.charge_with_spillover.call_args
        )
        self.assertEqual(credits, 12)

    def test_should_route_the_debit_through_the_project(self) -> None:
        """The ledger derives the payer from `project.organization`,
        so passing the project is what routes it."""
        project = mock.Mock()
        self._settle(scope=mock.Mock(user=None, project=project))

        _, kwargs = self.meter.return_value.charge_with_spillover.call_args
        self.assertIs(kwargs['project'], project)

    def test_should_bill_nobody_without_a_scope(self) -> None:
        """A real answer for an unattended call with no project, not
        an oversight."""
        self.assertIsNone(self._settle(scope=None))
        self.ledger.record.assert_not_called()

    def test_should_not_charge_a_model_it_cannot_price(self) -> None:
        self.ledger.record.return_value = _row(credits=None)

        self._settle()

        self.meter.return_value.charge_with_spillover.assert_not_called()

    def test_should_not_charge_when_the_row_did_not_write(self) -> None:
        self.ledger.record.side_effect = RuntimeError('db gone')

        self.assertIsNone(self._settle())
        self.meter.return_value.charge_with_spillover.assert_not_called()

    def test_should_survive_a_wallet_that_will_not_debit(self) -> None:
        """The work already happened; a billing hiccup must not
        surface as its failure."""
        self.meter.return_value.charge_with_spillover.side_effect = (
            RuntimeError('wallet')
        )

        self._settle()  # no exception

    def test_should_note_what_went_unfunded(self) -> None:
        self.meter.return_value.charge_with_spillover.return_value = 5

        with self.assertLogs(
            'apps.ai.framework.models.settlement', level='INFO',
        ) as logs:
            self._settle()

        self.assertIn('unfunded', ''.join(logs.output))


class VariantModelPricingTests(SimpleTestCase):
    """A context-window variant has to price at its base model's rates.

    The Claude Code sidecar reports whatever the CLI was pointed at,
    and that is configured as `deepseek-v4-pro[1m]`. An id that does
    not resolve prices at nothing — so before this, every sandbox run
    recorded its tokens and charged for none of them, without ever
    failing.
    """

    VARIANT = 'deepseek-v4-pro[1m]'

    def test_should_resolve_a_variant_to_its_base(self) -> None:
        from apps.ai.framework.models import get_model

        self.assertEqual(get_model(self.VARIANT).id, 'deepseek-v4-pro')

    def test_should_still_refuse_a_model_nobody_registered(self) -> None:
        from apps.ai.framework.models import get_model
        from apps.ai.framework.models.registry import UnknownModel

        with self.assertRaises(UnknownModel):
            get_model('not-a-model')

    def test_should_resolve_a_provider_alias(self) -> None:
        """`deepseek-chat` is DeepSeek's earlier id for the model this
        catalogue calls `deepseek-flash`. Rows recorded under it priced at
        nothing until the alias resolved."""
        from apps.ai.framework.models import get_model

        self.assertEqual(get_model('deepseek-chat').id, 'deepseek-flash')

    def test_should_say_so_when_a_row_prices_at_zero(self) -> None:
        """Zero-priced rows are how real spend goes unrecorded; the
        warning is what surfaces the catalogue gap before the invoice
        does."""
        from apps.ai.framework.models.provider_cost import (
            ProviderCostCalculator,
        )

        with self.assertLogs(
            'apps.ai.framework.models.provider_cost', level='WARNING',
        ) as logs:
            micros = ProviderCostCalculator().chat_cost_micros(
                provider='deepseek', model='not-a-model',
                input_tokens=10, output_tokens=1,
            )

        self.assertEqual(micros, 0)
        self.assertIn('priced at zero', ''.join(logs.output))

    def test_should_charge_a_variant_at_its_base_rates(self) -> None:
        from apps.ai.framework.models.usage import TokenLedger

        self.assertEqual(
            TokenLedger._chat_credits(self.VARIANT, 100_000, 5_000, 0, 0),
            TokenLedger._chat_credits(
                'deepseek-v4-pro', 100_000, 5_000, 0, 0,
            ),
        )

    def test_should_cost_a_variant_at_its_base_rates(self) -> None:
        """COGS as well as credits — the calculator checks the row's
        provider against the model's vendor, so both have to agree."""
        from apps.ai.framework.models.provider_cost import (
            ProviderCostCalculator,
        )

        micros = ProviderCostCalculator().chat_cost_micros(
            provider='deepseek', model=self.VARIANT,
            input_tokens=100_000, output_tokens=5_000,
        )

        self.assertGreater(micros, 0)


class PayerTests(SimpleTestCase):
    """Who a call can be billed to.

    The organisation pays, resolved from the project. Asking "is there
    a user?" instead left every unattended project-scoped call — a
    router decision, a background pass — recording tokens and paying
    for none of them.
    """

    @staticmethod
    def _model():
        from apps.ai.framework.models import CLAUDE_SONNET_46

        return CLAUDE_SONNET_46

    def test_should_bill_a_project_with_nobody_attached(self) -> None:
        self.assertTrue(self._model()._has_payer(None, mock.Mock()))

    def test_should_bill_a_user_with_no_project(self) -> None:
        """Falls back to their personal workspace."""
        self.assertTrue(self._model()._has_payer(mock.Mock(), None))

    def test_should_bill_nobody_when_there_is_nobody(self) -> None:
        self.assertFalse(self._model()._has_payer(None, None))


class RouterBillingTests(SimpleTestCase):
    """The router runs on every routed turn — the last place a free
    call belongs."""

    def _decide(self, scope):
        from apps.ai.services.agent_router.provider import LLMRouterProvider

        model = mock.Mock()
        model.generate.return_value = mock.Mock(
            content_blocks=[], input_tokens=10, output_tokens=2,
        )
        provider = LLMRouterProvider(ai_model=model)
        try:
            provider.decide(
                prompt='p', valid_slugs=['a'], usage_scope=scope,
            )
        except Exception:
            pass
        return model

    def test_should_hand_the_payer_to_the_model(self) -> None:
        project = mock.Mock()
        model = self._decide(mock.Mock(user=None, project=project))

        _, kwargs = model.generate.call_args
        self.assertIs(kwargs['project'], project)

    def test_should_survive_a_scope_that_names_nobody(self) -> None:
        model = self._decide(None)

        _, kwargs = model.generate.call_args
        self.assertIsNone(kwargs['project'])
        self.assertIsNone(kwargs['user'])


class PassingOnTests(SettlementTests):
    """A caller that keeps its own account of what its work cost hears of
    each row once it is recorded and charged, and never gets in its way."""

    def test_should_pass_on_the_row_once_it_is_charged(self) -> None:
        heard = mock.Mock()

        with mock.patch.object(UsageSettlement, 'charge') as charge:
            charge.side_effect = lambda *a: heard.assert_not_called()
            self._settle(scope=mock.Mock(user=None, project=mock.Mock(), on_usage=heard))

        charge.assert_called_once()
        heard.assert_called_once_with(self.ledger.record.return_value)

    def test_should_keep_the_row_when_the_caller_fails(self) -> None:
        heard = mock.Mock(side_effect=RuntimeError('boom'))

        row = self._settle(scope=mock.Mock(user=None, project=mock.Mock(), on_usage=heard))

        self.assertIs(row, self.ledger.record.return_value)

    def test_should_tell_nobody_of_a_row_that_did_not_write(self) -> None:
        self.ledger.record.return_value = None
        heard = mock.Mock()

        self._settle(scope=mock.Mock(user=None, project=mock.Mock(), on_usage=heard))

        heard.assert_not_called()

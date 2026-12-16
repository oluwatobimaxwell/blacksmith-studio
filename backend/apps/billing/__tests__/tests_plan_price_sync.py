"""Plan prices, made to exist at each vendor."""

from __future__ import annotations

from io import StringIO
from unittest import mock

from django.core.management import call_command
from django.test import TestCase

from apps.billing.exceptions import PriceNotPublished, PriceSyncFailed
from apps.billing.models import PlanPrice, ProviderPrice
from apps.billing.providers.fake import FakePaymentProvider
from apps.billing.providers.stripe import StripePaymentProvider
from apps.billing.services import PlanPriceSync

AVAILABLE = 'apps.billing.services.prices.plan_price_sync.available_providers'


class PlanPriceSyncTests(TestCase):
    def setUp(self) -> None:
        FakePaymentProvider.reset()
        patcher = mock.patch(AVAILABLE, return_value=[FakePaymentProvider])
        patcher.start()
        self.addCleanup(patcher.stop)
        self.monthly = PlanPrice.objects.get(plan__slug='plus', currency='usd', interval='month')

    def created(self) -> list[str]:
        return [details['plan_slug'] for method, details in FakePaymentProvider.journal if method == 'create_price']

    def test_should_publish_a_price_to_every_provider_that_syncs(self) -> None:
        [row] = PlanPriceSync().sync(self.monthly)

        self.assertEqual((row.provider, row.amount_minor, row.active), ('fake', 1_400, True))

    def test_should_bill_a_yearly_price_as_twelve_months(self) -> None:
        yearly = PlanPrice.objects.get(plan__slug='plus', currency='usd', interval='year')

        [row] = PlanPriceSync().sync(yearly)

        self.assertEqual(row.amount_minor, 1_190 * 12)

    def test_should_leave_a_price_already_at_its_amount_alone(self) -> None:
        PlanPriceSync().sync(self.monthly)
        PlanPriceSync().sync(self.monthly)

        self.assertEqual(self.created(), ['plus'])

    def test_should_replace_a_changed_price_and_retire_the_old_one(self) -> None:
        [old] = PlanPriceSync().sync(self.monthly)
        self.monthly.amount_minor = 1_600
        self.monthly.save()

        [new] = PlanPriceSync().sync(self.monthly)

        old.refresh_from_db()
        self.assertFalse(old.active)
        self.assertEqual((new.amount_minor, new.active), (1_600, True))
        self.assertIn(('retire_price', {'id': old.external_id}), FakePaymentProvider.journal)

    def test_should_retire_without_replacing_a_price_that_drops_to_free(self) -> None:
        [old] = PlanPriceSync().sync(self.monthly)
        self.monthly.amount_minor = 0
        self.monthly.save()

        self.assertEqual(PlanPriceSync().sync(self.monthly), [])

        old.refresh_from_db()
        self.assertFalse(old.active)

    def test_should_refuse_in_plain_words_when_the_vendor_fails(self) -> None:
        with mock.patch.object(FakePaymentProvider, '_create_price', side_effect=RuntimeError('vendor 502 trace')):
            with self.assertRaises(PriceSyncFailed) as refused:
                PlanPriceSync().sync(self.monthly)

        self.assertNotIn('502', str(refused.exception))
        self.assertIn('Plus', str(refused.exception))
        self.assertFalse(ProviderPrice.objects.exists())

    def test_should_skip_a_provider_that_cannot_charge_the_currency(self) -> None:
        naira = PlanPrice.objects.create(plan=self.monthly.plan, currency='ngn', interval='month', amount_minor=1_000_000)

        with mock.patch(AVAILABLE, return_value=[StripePaymentProvider]), mock.patch('stripe.Price.create') as create:
            self.assertEqual(PlanPriceSync().sync(naira), [])

        create.assert_not_called()

    def test_should_answer_checkout_with_the_active_price(self) -> None:
        [row] = PlanPriceSync().sync(self.monthly)

        with mock.patch('apps.billing.services.prices.plan_price_sync.provider_class', return_value=FakePaymentProvider):
            found = PlanPriceSync().active_external_id(plan_slug='plus', interval='monthly', provider='fake')

        self.assertEqual(found, row.external_id)

    def test_should_say_when_no_vendor_price_was_published(self) -> None:
        with self.assertRaises(PriceNotPublished):
            PlanPriceSync().active_external_id(plan_slug='plus', interval='annual', provider='stripe')

    def test_should_publish_every_price_from_the_command(self) -> None:
        out = StringIO()

        call_command('sync_plan_prices', stdout=out)

        # A hiring plan's extra trial is paid once, priced at checkout.
        priced = PlanPrice.objects.filter(amount_minor__gt=0).exclude(kind='extra_seat', plan__workspace_kind='hiring').count()
        self.assertEqual(ProviderPrice.objects.filter(active=True).count(), priced)
        self.assertIn(f'{priced} price(s) published.', out.getvalue())


class ApplyPlanCatalogPublishesTests(TestCase):
    """A database that started from the catalogue has prices no vendor has,
    and nothing for the catalogue to change: starting up publishes them."""

    def setUp(self) -> None:
        FakePaymentProvider.reset()
        patcher = mock.patch(AVAILABLE, return_value=[FakePaymentProvider])
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_should_publish_every_price_no_vendor_has_yet(self) -> None:
        call_command('apply_plan_catalog', stdout=StringIO())

        self.assertTrue(
            ProviderPrice.objects.filter(provider='fake', plan_price__plan__slug='lite', plan_price__interval='month').exists()
        )

    def test_should_publish_nothing_again_once_every_price_is_out(self) -> None:
        call_command('apply_plan_catalog', stdout=StringIO())
        published = ProviderPrice.objects.count()

        call_command('apply_plan_catalog', stdout=StringIO())

        self.assertEqual(ProviderPrice.objects.count(), published)

from __future__ import annotations

from apps.billing.providers.capabilities import CapabilityMissing, PriceRequest

__all__ = ['PriceSyncContract']


class PriceSyncContract:
    """Tests every `PriceSync` inherits. Pair with
    `PaymentProviderContract` for its hooks."""

    def vendor_creates_price(self, external_id: str):
        """A context in which the vendor creates a price and returns `external_id`."""
        raise NotImplementedError

    def vendor_retires_price(self):
        """A context yielding something whose `.called` says the vendor was asked."""
        raise NotImplementedError

    def price_request(self, **overrides) -> PriceRequest:
        provider = self.make_provider()
        values = {
            'plan_slug': 'plus', 'plan_name': 'Plus', 'interval': 'month', 'amount_minor': 1_400,
            'currency': sorted(provider.PRICE_CURRENCIES)[0], **overrides,
        }
        return PriceRequest(**values)

    def test_contract_should_return_the_vendors_id_for_a_new_price(self) -> None:
        with self.vendor_creates_price('price_vendor_1'):
            external_id = self.make_provider().publish_price(self.price_request())

        self.assertEqual(external_id, 'price_vendor_1')

    def test_contract_should_refuse_to_publish_a_free_price(self) -> None:
        with self.assertRaises(ValueError):
            self.make_provider().publish_price(self.price_request(amount_minor=0))

    def test_contract_should_refuse_a_currency_it_cannot_charge(self) -> None:
        with self.assertRaises(CapabilityMissing):
            self.make_provider().publish_price(self.price_request(currency='XXX'))

    def test_contract_should_retire_a_price_at_the_vendor(self) -> None:
        with self.vendor_retires_price() as retired:
            self.make_provider().retire_price('price_vendor_1')

        self.assertTrue(retired.called)

    def test_contract_should_ignore_retiring_nothing(self) -> None:
        with self.vendor_retires_price() as retired:
            self.make_provider().retire_price('')

        self.assertFalse(retired.called)

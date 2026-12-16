"""Registry resolves `stripe` to the concrete impl and raises a
typed error on unknown slugs."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.billing.providers import UnknownProvider, get_provider
from apps.billing.providers.stripe import StripePaymentProvider


class ProviderRegistryTests(SimpleTestCase):
    def test_get_provider_stripe_returns_concrete_impl(self) -> None:
        provider = get_provider('stripe')
        self.assertIsInstance(provider, StripePaymentProvider)
        self.assertEqual(provider.slug, 'stripe')

    def test_get_provider_unknown_raises(self) -> None:
        with self.assertRaises(UnknownProvider):
            get_provider('adyen')

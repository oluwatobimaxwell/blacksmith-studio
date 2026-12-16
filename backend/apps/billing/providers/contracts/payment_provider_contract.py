"""What every payment provider must do, as tests it inherits.

A provider's test module subclasses this with `TestCase` and fills in
the hooks; the tests come with it. Not collected on its own: the file
name doesn't match the test pattern, and it isn't a `TestCase`.
"""

from __future__ import annotations

from utils.money import Currencies

from apps.billing.providers.base import SignatureError

__all__ = ['PaymentProviderContract']


class PaymentProviderContract:
    # ── hooks ──────────────────────────────────────────────────────────

    def make_provider(self):
        raise NotImplementedError

    def genuine_webhook(self) -> tuple[bytes, dict]:
        """A body and headers the provider should accept as genuine."""
        raise NotImplementedError

    def foreign_event(self) -> dict:
        """A verified event this provider doesn't act on."""
        raise NotImplementedError

    def make_subject(self):
        from apps.billing.__tests__.factories import make_subject

        return make_subject()

    # ── contract ───────────────────────────────────────────────────────

    def test_contract_should_describe_itself(self) -> None:
        provider = self.make_provider()
        for attribute in ('slug', 'name', 'blurb'):
            self.assertTrue(getattr(provider, attribute), msg=attribute)
        self.assertRegex(provider.charge_currency, r'^[A-Z]{3}$')
        # Its words and symbol come from the registry, not the provider.
        self.assertEqual(Currencies.get(provider.charge_currency).code, provider.charge_currency)
        self.assertGreater(provider.min_credits, 0)

    def test_contract_should_accept_a_genuine_webhook(self) -> None:
        payload, headers = self.genuine_webhook()

        self.assertIsInstance(self.make_provider().verify_webhook(payload, headers), dict)

    def test_contract_should_refuse_an_unsigned_webhook(self) -> None:
        payload, _ = self.genuine_webhook()

        with self.assertRaises(SignatureError):
            self.make_provider().verify_webhook(payload, {})

    def test_contract_should_treat_an_event_it_does_not_act_on_as_unknown(self) -> None:
        event = self.make_provider().parse_event(self.foreign_event())

        self.assertEqual(event.kind, 'unknown')

    def test_contract_should_key_an_event_the_same_way_every_time(self) -> None:
        provider = self.make_provider()
        event = self.foreign_event()

        self.assertEqual(provider.event_ref(event), provider.event_ref(event))

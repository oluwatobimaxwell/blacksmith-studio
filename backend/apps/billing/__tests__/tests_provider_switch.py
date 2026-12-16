"""Turning a payment provider off.

The switch lives entirely in `config/settings/base/payments.py`: a
disabled provider's credentials are not read, so it reports itself
unconfigured and drops out of the offer on its own. Nothing in
`apps/billing` knows a second word for "off", which is the property
worth holding — a flag the offer list forgot to check would put a
provider in front of a buyer that the deployment had switched away.

Reloading the module is the only honest way to test import-time
settings, so that is what these do.
"""

from __future__ import annotations

import importlib
import os
from unittest import mock

from django.test import SimpleTestCase, override_settings

from apps.billing.providers import available_providers

# The switches are pinned as well as the keys. A developer who turned
# a provider off in their own `.env` is ambient here — `patch.dict`
# adds to the environment rather than replacing it — and a test that
# reads it passes or fails on whose machine it runs.
KEYS = {
    'STRIPE_ENABLED': 'true',
    'FLUTTERWAVE_ENABLED': 'true',
    'PAYSTACK_ENABLED': 'true',
    'STRIPE_API_KEY': 'sk_test_x',
    'FLUTTERWAVE_SECRET_KEY': 'FLWSECK_TEST-x',
    'FLUTTERWAVE_PUBLIC_KEY': 'FLWPUBK_TEST-x',
    'FLUTTERWAVE_WEBHOOK_SECRET': 'hash-from-dashboard',
}


def load_payments(**env: str):
    """The settings module as a deployment with this environment would
    have imported it."""
    from config.settings.base import payments

    with mock.patch.dict(os.environ, {**KEYS, **env}, clear=False):
        return importlib.reload(payments)


class ProviderSwitchTests(SimpleTestCase):
    def tearDown(self) -> None:
        # Leave the module as the running process had it, or every
        # test after this one reads a reloaded copy.
        load_payments()

    def test_should_read_both_providers_credentials_by_default(self) -> None:
        """Nothing changes for a deployment that never sets a switch."""
        payments = load_payments()

        self.assertTrue(payments.STRIPE_ENABLED)
        self.assertTrue(payments.FLUTTERWAVE_ENABLED)
        self.assertEqual(payments.STRIPE_API_KEY, 'sk_test_x')
        self.assertEqual(payments.FLUTTERWAVE_SECRET_KEY, 'FLWSECK_TEST-x')

    def test_should_withhold_the_keys_of_a_disabled_provider(self) -> None:
        payments = load_payments(FLUTTERWAVE_ENABLED='false')

        self.assertEqual(payments.FLUTTERWAVE_SECRET_KEY, '')
        self.assertEqual(payments.FLUTTERWAVE_PUBLIC_KEY, '')
        # The other one is untouched — this is a switch per provider,
        # not a mode.
        self.assertEqual(payments.STRIPE_API_KEY, 'sk_test_x')

    def test_should_still_verify_webhooks_for_a_disabled_provider(self) -> None:
        """A payment already in flight has to settle. A blank
        verification secret rejects its webhook, which is money taken
        and credits never delivered."""
        payments = load_payments(
            FLUTTERWAVE_ENABLED='false', STRIPE_ENABLED='false',
        )

        self.assertEqual(
            payments.FLUTTERWAVE_WEBHOOK_SECRET, 'hash-from-dashboard',
        )

    def test_should_stay_on_for_anything_that_is_not_a_no(self) -> None:
        """A typo must not silently disable a provider, and neither
        should the empty string an unset compose variable produces.
        Losing a way to pay is not a failure anyone notices until a
        buyer cannot pay."""
        for value in ('true', 'TRUE', 'yes', '1', '', '  '):
            with self.subTest(value=value):
                payments = load_payments(FLUTTERWAVE_ENABLED=value)
                self.assertEqual(
                    payments.FLUTTERWAVE_SECRET_KEY, 'FLWSECK_TEST-x',
                )

    def test_should_switch_off_on_any_ordinary_no(self) -> None:
        for value in ('false', 'FALSE', ' False ', '0', 'no', 'off'):
            with self.subTest(value=value):
                payments = load_payments(FLUTTERWAVE_ENABLED=value)
                self.assertEqual(payments.FLUTTERWAVE_SECRET_KEY, '')


class DisabledProviderOfferTests(SimpleTestCase):
    """The point of doing it in settings: the rest of the app needs no
    telling."""

    @override_settings(
        STRIPE_API_KEY='sk_x', FLUTTERWAVE_SECRET_KEY='', PAYSTACK_SECRET_KEY='',
    )
    def test_should_drop_a_disabled_provider_from_the_offer(self) -> None:
        self.assertEqual(
            [cls.slug for cls in available_providers()], ['stripe'],
        )

    @override_settings(
        STRIPE_API_KEY='', FLUTTERWAVE_SECRET_KEY='FLWSECK-x', PAYSTACK_SECRET_KEY='',
    )
    def test_should_leave_the_other_one_offering(self) -> None:
        self.assertEqual(
            [cls.slug for cls in available_providers()], ['flutterwave'],
        )

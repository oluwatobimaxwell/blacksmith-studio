"""The startup check on `DEFAULT_PAYMENT_PROVIDER`.

Worth a test because the thing it guards is invisible until money is
involved: the setting is read per-request, deep inside
`CheckoutService`, so a slug naming a provider we have not written
looks completely fine until a customer presses Buy and gets a 500.
"""

from __future__ import annotations

from django.test import SimpleTestCase, override_settings

from apps.billing.checks import (
    check_a_provider_can_take_money,
    check_default_payment_provider,
    check_fake_provider_stays_in_development,
    check_provider_supports_billing_mode,
)


class DefaultPaymentProviderCheckTests(SimpleTestCase):
    @override_settings(DEFAULT_PAYMENT_PROVIDER='stripe')
    def test_passes_for_a_registered_provider(self) -> None:
        self.assertEqual(check_default_payment_provider(None), [])

    @override_settings(DEFAULT_PAYMENT_PROVIDER='flutterwave')
    def test_passes_now_that_flutterwave_is_written(self) -> None:
        """The slug from the original incident, which now ships. The
        check reads the registry rather than a list of names, so
        writing the provider is the whole fix — nothing here was
        edited to let it through."""
        self.assertEqual(check_default_payment_provider(None), [])

    @override_settings(DEFAULT_PAYMENT_PROVIDER='adyen')
    def test_fails_for_a_provider_we_have_not_written(self) -> None:
        """The shape of the real incident. A named vendor makes the
        setting look deliberate rather than wrong — and one we have
        not written can no more take a payment than a typo can."""
        errors = check_default_payment_provider(None)

        self.assertEqual(len(errors), 1)
        self.assertEqual(errors[0].id, 'billing.E001')
        # The hint has to name what *is* available, or the reader is
        # left guessing which slugs exist.
        self.assertIn('stripe', errors[0].hint)
        self.assertIn('flutterwave', errors[0].hint)

    @override_settings(DEFAULT_PAYMENT_PROVIDER='')
    def test_fails_when_unset(self) -> None:
        self.assertEqual(len(check_default_payment_provider(None)), 1)


class ProviderSupportsBillingModeCheckTests(SimpleTestCase):
    """The pairing E001 cannot see: a provider we ship, configured for
    a mode it cannot serve."""

    @override_settings(DEFAULT_PAYMENT_PROVIDER='stripe', BILLING_MODE='plan')
    def test_passes_when_the_provider_can_subscribe(self) -> None:
        self.assertEqual(check_provider_supports_billing_mode(None), [])

    @override_settings(DEFAULT_PAYMENT_PROVIDER='flutterwave', BILLING_MODE='credit')
    def test_passes_for_a_credits_only_provider_in_credit_mode(self) -> None:
        """The supported pairing, and the only one Flutterwave has."""
        self.assertEqual(check_provider_supports_billing_mode(None), [])

    @override_settings(DEFAULT_PAYMENT_PROVIDER='flutterwave', BILLING_MODE='plan')
    def test_fails_for_a_credits_only_provider_in_plan_mode(self) -> None:
        """Plan mode routes the Plans page and mints subscription
        sessions, so this deployment looks configured until the first
        upgrade raises."""
        errors = check_provider_supports_billing_mode(None)

        self.assertEqual(len(errors), 1)
        self.assertEqual(errors[0].id, 'billing.E002')
        self.assertIn('BILLING_MODE=credit', errors[0].hint)

    @override_settings(DEFAULT_PAYMENT_PROVIDER='adyen', BILLING_MODE='plan')
    def test_stays_quiet_about_a_provider_that_does_not_exist(self) -> None:
        """E001's report, not this one's — and resolving the slug here
        would raise `UnknownProvider` out of a check."""
        self.assertEqual(check_provider_supports_billing_mode(None), [])


class ProviderCanTakeMoneyCheckTests(SimpleTestCase):
    """The gap the other two cannot see: every provider unconfigured
    at once, which boots clean and offers nobody a way to pay."""

    @override_settings(
        BILLING_ENABLED=True,
        STRIPE_API_KEY='',
        FLUTTERWAVE_SECRET_KEY='',
        PAYSTACK_SECRET_KEY='',
    )
    def test_fails_when_nothing_can_charge(self) -> None:
        errors = check_a_provider_can_take_money(None)

        self.assertEqual(len(errors), 1)
        self.assertEqual(errors[0].id, 'billing.E003')
        # The hint has to name the thing that actually went wrong the
        # first time — keys set in the deploy UI that the container
        # was never passed.
        self.assertIn('env', errors[0].hint)

    @override_settings(
        BILLING_ENABLED=True,
        STRIPE_API_KEY='',
        FLUTTERWAVE_SECRET_KEY='',
        PAYSTACK_SECRET_KEY='sk_test_x',
    )
    def test_passes_when_one_provider_can(self) -> None:
        """One is enough. Which ways to pay a deployment offers is its
        own business; having none while charging is not."""
        self.assertEqual(check_a_provider_can_take_money(None), [])

    @override_settings(
        BILLING_ENABLED=False,
        STRIPE_API_KEY='',
        FLUTTERWAVE_SECRET_KEY='',
        PAYSTACK_SECRET_KEY='',
    )
    def test_stays_quiet_when_billing_is_off(self) -> None:
        """Every dev machine and most CI runs. Nothing is being
        charged, so nothing needs to be able to charge."""
        self.assertEqual(check_a_provider_can_take_money(None), [])

    @override_settings(
        BILLING_ENABLED=True,
        STRIPE_API_KEY='',
        FLUTTERWAVE_SECRET_KEY='',
        PAYSTACK_SECRET_KEY='',
    )
    def test_fires_only_where_billing_was_asked_for(self) -> None:
        """The check is sound because `BILLING_ENABLED` is opt-in.

        It defaulted on in code while `.env.example` and the staging
        compose both defaulted it off, so a CI run — which sets
        neither — looked like a billing deployment holding no
        credentials, and this check failed the build. The default
        moved rather than the check weakening: an environment that
        says it charges must be able to.
        """
        self.assertEqual(len(check_a_provider_can_take_money(None)), 1)


class FakeProviderCheckTests(SimpleTestCase):
    @override_settings(BILLING_FAKE_PROVIDER=True, DEBUG=False)
    def test_should_refuse_the_fake_provider_outside_development(self) -> None:
        errors = check_fake_provider_stays_in_development(None)

        self.assertEqual([error.id for error in errors], ['billing.E004'])

    @override_settings(BILLING_FAKE_PROVIDER=True, DEBUG=True)
    def test_should_allow_the_fake_provider_in_development(self) -> None:
        self.assertEqual(check_fake_provider_stays_in_development(None), [])

    @override_settings(BILLING_FAKE_PROVIDER=False, DEBUG=False)
    def test_should_say_nothing_when_the_fake_provider_is_off(self) -> None:
        self.assertEqual(check_fake_provider_stays_in_development(None), [])

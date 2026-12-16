"""Startup checks for billing configuration.

Payment settings fail in the worst possible place: at the moment a
customer presses Buy. `DEFAULT_PAYMENT_PROVIDER=flutterwave` sat in an
environment back when no such provider was written, for as long as
nobody bought anything, then surfaced as an unhandled 500 and a stack
trace from `get_provider` — with the buyer told only that something
went wrong.

Nothing about that failure needed a request to discover. The registry
is populated at import time and the setting is read from the
environment, so the mismatch exists the moment the process starts.
Django's check framework is where that belongs: `manage.py check` runs
in CI and on every `runserver`, and `migrate` refuses to proceed on an
error, so a bad slug stops a deploy instead of a purchase.
"""

from __future__ import annotations

from django.conf import settings
from django.core.checks import Error, register

from apps.billing.mode import CREDIT_MODE, PLAN_MODE, is_plan_mode, is_usage_mode
from apps.billing.providers import (
    SubscriptionBilling,
    available_providers,
    provider_class,
    registered_providers,
)


@register()
def check_default_payment_provider(app_configs, **kwargs) -> list[Error]:
    """`DEFAULT_PAYMENT_PROVIDER` must name a provider we ship.

    Only slugs in the registry can mint a checkout session. A slug we
    intend to support but have not written yet is indistinguishable
    from a typo at runtime, and both are equally unable to take money.
    """
    slug = getattr(settings, 'DEFAULT_PAYMENT_PROVIDER', None)
    known = registered_providers()

    if slug in known:
        return []

    return [
        Error(
            f'DEFAULT_PAYMENT_PROVIDER={slug!r} is not a registered payment '
            'provider, so no checkout session can be created.',
            hint=(
                'Set DEFAULT_PAYMENT_PROVIDER to one of: '
                f'{", ".join(sorted(known)) or "(none registered)"}. '
                'Adding a provider means writing it under '
                'apps/billing/providers/ and registering it in '
                'providers/registry.py — the setting alone does not '
                'bring one into existence.'
            ),
            id='billing.E001',
        ),
    ]


@register()
def check_provider_supports_billing_mode(app_configs, **kwargs) -> list[Error]:
    """A credits-only provider cannot be the one running plan mode.

    Flutterwave takes top-ups and is no `SubscriptionBilling`, so asking
    it for a subscription raises `CapabilityMissing` — the honest
    failure, but only if nothing asks. Plan mode asks: the Plans page is
    routed, `Upgrade` mints a subscription session, and the first person
    to press it gets a 500 from a deployment that looked configured.

    Same reasoning as E001, one level up. The pairing is wrong the
    moment the process starts, so it is a check rather than a
    surprise, and E001 running first means this one can trust the
    registry to answer.
    """
    if not is_plan_mode():
        return []

    slug = getattr(settings, 'DEFAULT_PAYMENT_PROVIDER', None)
    if slug not in registered_providers():
        # E001 already reports this, and resolving it here would only
        # raise `UnknownProvider` out of a check.
        return []

    if SubscriptionBilling.offered_by(provider_class(slug)):
        return []

    return [
        Error(
            f'DEFAULT_PAYMENT_PROVIDER={slug!r} cannot create subscriptions, '
            f'but BILLING_MODE is {PLAN_MODE!r}, which is the mode that asks '
            'it to.',
            hint=(
                f'Set BILLING_MODE={CREDIT_MODE} to sell top-ups through this '
                'provider, or point DEFAULT_PAYMENT_PROVIDER at one that '
                'supports subscriptions. A provider offers them by inheriting '
                '`SubscriptionBilling`.'
            ),
            id='billing.E002',
        ),
    ]


@register()
def check_a_provider_can_take_money(app_configs, **kwargs) -> list[Error]:
    """Billing on and nobody able to charge for it.

    A provider is offered only if it holds credentials, which is what
    keeps a half-configured deployment from showing a button that
    dies on the redirect. The failure it cannot catch is all of them
    being unconfigured at once: the app boots clean, gates usage on
    credits, and offers no way to buy any — a wall with no door, and
    nothing in the logs about it.

    Easy to reach by accident, and how it happened here: the
    credentials were set in the deploy UI, but the compose file
    forwarded only Stripe's into the container, so the others were
    never seen. Nothing said so until someone opened the chooser.
    """
    if not getattr(settings, 'BILLING_ENABLED', False):
        return []
    # Usage mode sells nothing, so it needs nobody to take a payment.
    if is_usage_mode():
        return []
    if available_providers():
        return []

    return [
        Error(
            'BILLING_ENABLED is on, but no payment provider has '
            'credentials — nothing can take a payment.',
            hint=(
                'Set the secret key for at least one provider '
                '(STRIPE_API_KEY, FLUTTERWAVE_SECRET_KEY, '
                'PAYSTACK_SECRET_KEY), and check the container is '
                'actually passed it — a deployment that lists env '
                'vars by name drops any it was not told about. Or '
                'set BILLING_ENABLED=False if this environment is '
                'not meant to charge.'
            ),
            id='billing.E003',
        ),
    ]


@register()
def check_fake_provider_stays_in_development(app_configs, **kwargs) -> list[Error]:
    """The fake provider takes no money and accepts any webhook carrying
    its fixed signature. Outside development that is free plans for
    anyone who reads the code."""
    if not getattr(settings, 'BILLING_FAKE_PROVIDER', False) or settings.DEBUG:
        return []
    return [
        Error(
            'BILLING_FAKE_PROVIDER is on while DEBUG is off.',
            hint='Turn BILLING_FAKE_PROVIDER off; it is for development and tests only.',
            id='billing.E004',
        ),
    ]

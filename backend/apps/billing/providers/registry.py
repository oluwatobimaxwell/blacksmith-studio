"""Provider registry. `get_provider(slug)` is the single resolver —
the webhook view and the Checkout services all go through it so swapping or adding a provider stays mechanical.
"""

from __future__ import annotations

from apps.billing.providers.capabilities import PaymentProvider


class UnknownProvider(Exception):
    """Raised when a webhook URL or env var names a provider that
    isn't registered. Surfaces as 404 from the webhook view."""


_REGISTRY: dict[str, type[PaymentProvider]] = {}


def register_provider(slug: str, provider_cls: type[PaymentProvider]) -> None:
    _REGISTRY[slug] = provider_cls


def registered_providers() -> frozenset[str]:
    """Slugs that can actually mint a session.

    Read by the startup check, so a setting naming a provider we have
    not written yet fails the deploy rather than the first purchase.
    """
    return frozenset(_REGISTRY)


def available_providers() -> list[type[PaymentProvider]]:
    """Providers a buyer can actually be sent to, in registration
    order.

    Registered *and* holding credentials. The top-up screen offers
    every one of these and lets the buyer pick, so the two questions
    that used to be one — is it written, is it configured — now have
    to be asked separately: a deployment with Stripe keys and no
    Flutterwave secret must show one button rather than two and a
    failed redirect.

    Classes, not instances, and everything read off one is a class
    attribute. Constructing a provider is not free of consequence —
    `StripePaymentProvider.__init__` assigns the Stripe SDK's global
    api key — and a read-only "who is on offer" should not be writing
    process state, on this or on any provider added later.

    Order here is registration order, deliberately not a ranking. Who
    should be offered first depends on where the buyer is, which is a
    browser fact the server does not have.
    """
    return [cls for cls in _REGISTRY.values() if cls.is_configured()]


def subscription_providers() -> list[type[PaymentProvider]]:
    """Providers a buyer can take a plan with: on offer, and selling
    subscriptions in this deployment."""
    from apps.billing.providers.capabilities import SubscriptionBilling

    return [cls for cls in available_providers() if SubscriptionBilling.offered_by(cls)]


def default_provider() -> PaymentProvider:
    """The provider that mints a session when nobody chose one.

    Every caller that needs "whatever the deployment is set to" goes
    through here, so the setting is read in one place rather than
    spelled out beside each `get_provider` call.
    """
    from django.conf import settings

    return get_provider(settings.DEFAULT_PAYMENT_PROVIDER)


def provider_class(slug: str) -> type[PaymentProvider]:
    """The registered class for a slug, without building one.

    For the questions a provider answers about itself — what it
    charges in, whether it can subscribe, whether it is configured.
    The startup check asks one of those on every management command,
    and instantiating to read a class attribute would put the Stripe
    SDK's api key assignment in the path of `migrate`.
    """
    cls = _REGISTRY.get(slug)
    if cls is None:
        raise UnknownProvider(f'No payment provider registered for slug={slug!r}')
    return cls


def get_provider(slug: str) -> PaymentProvider:
    return provider_class(slug)()


# Register the concrete providers we ship. What each can do is what it
# inherits and has switched on: Flutterwave sells top-ups only, and
# Paystack sells plans only with `PAYSTACK_SUBSCRIPTIONS_ENABLED`.
def _bootstrap() -> None:
    from apps.billing.providers.flutterwave import FlutterwavePaymentProvider
    from apps.billing.providers.paystack import PaystackPaymentProvider
    from apps.billing.providers.stripe import StripePaymentProvider
    # Keyed on the class's own slug: two spellings of one identifier
    # is a registry that can be looked up under a name the provider
    # does not answer to.
    register_provider(StripePaymentProvider.slug, StripePaymentProvider)
    register_provider(FlutterwavePaymentProvider.slug, FlutterwavePaymentProvider)
    register_provider(PaystackPaymentProvider.slug, PaystackPaymentProvider)

    from django.conf import settings

    if getattr(settings, 'BILLING_FAKE_PROVIDER', False):
        from apps.billing.providers.fake import FakePaymentProvider

        register_provider(FakePaymentProvider.slug, FakePaymentProvider)


_bootstrap()

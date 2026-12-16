"""`CheckoutService` — provider-agnostic facade over Checkout flows.

Resolves the provider the buyer chose, or the deployment's default,
then delegates. The provider's `create_subscription_session` knows how
to mint a hosted checkout URL for the subject + plan + interval.
"""

from __future__ import annotations

from apps.billing.plans import PlanCatalog
from apps.billing.providers import CreditCheckout, SubscriptionBilling, default_provider, get_provider
from apps.billing.services.checkout.credit_amount_out_of_range import CreditAmountOutOfRange
from apps.billing.services.checkout.provider_unavailable import ProviderUnavailable
from apps.billing.services.seats.extra_seats import ExtraSeats
from apps.billing.services.subjects.billing_subject import BillingSubject


class CheckoutService:
    def create_subscription_session(
        self,
        *,
        subject: BillingSubject,
        plan_slug: str,
        interval: str,
        success_url: str,
        cancel_url: str,
        extra_seats: int = 0,
        provider_slug: str | None = None,
    ) -> str:
        """At the provider the buyer chose: Stripe charges dollars and
        Paystack naira, and only the buyer knows which their card takes."""
        # New signups already got a 30-day Free trial; anyone hitting
        # checkout is converting to a paid tier. Stripe shouldn't stack
        # another trial_period_days on top — pass 0.
        plan = PlanCatalog.require_for_sale(plan_slug, subject.organization.kind)
        seats = ExtraSeats().checkout_terms(subject.organization, plan, extra_seats)
        provider = SubscriptionBilling.of(self._configured(provider_slug))
        return provider.create_subscription_session(
            subject=subject,
            plan_slug=plan_slug,
            interval=interval,
            success_url=success_url,
            cancel_url=cancel_url,
            trial_days=0,
            **seats,
        )

    def create_credit_session(
        self,
        *,
        subject: BillingSubject,
        credits: int,
        success_url: str,
        cancel_url: str,
        provider_slug: str | None = None,
    ) -> str:
        """Mint a top-up URL, at the provider the buyer chose.

        A choice rather than a deployment setting, because the two
        providers take different money: Flutterwave debits naira and
        Stripe dollars, and which of those a given buyer's card
        accepts is the one thing neither we nor the setting can know.
        `DEFAULT_PAYMENT_PROVIDER` stays the answer when nobody chose
        — non-HTTP callers, and any client that has not been taught to
        ask.
        """
        provider = self._configured(provider_slug)

        # Bounded by whoever is taking it. A flat product minimum
        # would refuse the small naira purchase this provider exists
        # to allow.
        if credits < provider.min_credits:
            raise CreditAmountOutOfRange(
                f'{provider.slug} takes a minimum of {provider.min_credits} '
                f'credits, got {credits}.'
            )

        return CreditCheckout.of(provider).create_credit_session(
            subject=subject,
            credits=credits,
            success_url=success_url,
            cancel_url=cancel_url,
        )

    @staticmethod
    def _configured(provider_slug: str | None):
        """The chosen provider, or the default, refusing one holding no
        credentials. Guarded here as well as in the serializers, so a
        caller that is not an HTTP request cannot send someone to it: it
        fails on the redirect, after the buyer has committed."""
        provider = get_provider(provider_slug) if provider_slug else default_provider()
        if not provider.is_configured():
            raise ProviderUnavailable(f'{provider.slug!r} has no credentials configured.')
        return provider

    def cancel_subscription(
        self,
        *,
        subject: BillingSubject,
        at_period_end: bool = True,
    ) -> None:
        provider = SubscriptionBilling.for_subscription(subject.subscription)
        provider.cancel_subscription(subject=subject, at_period_end=at_period_end)

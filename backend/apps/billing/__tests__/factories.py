"""Shared test factories for the billing app."""

from __future__ import annotations

from apps.organizations.models import Organization
from apps.organizations.services import OrganizationService
from apps.users.models import CustomUser

from apps.billing.models import CreditWallet, Subscription, SubscriptionStatus
from apps.billing.services import BillingSubject, BillingSubjectService


def make_user(email: str = 'pay@example.com', first_name: str = 'Pay') -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='hunter22', first_name=first_name,
    )


def make_subject(user: CustomUser | None = None) -> BillingSubject:
    return BillingSubjectService().for_user_subject(user or make_user())


def make_academy_subject(
    *,
    owner: CustomUser | None = None,
    name: str = 'Test Academy',
    billing_email: str = 'b@x.io',
) -> BillingSubject:
    owner = owner or make_user(email='owner@academy.io')
    org = OrganizationService().create_academy(
        name=name, owner=owner, billing_email=billing_email,
    )
    return BillingSubjectService().for_organization(org)


def upgrade_subject_to_plan(subject: BillingSubject, plan_slug: str) -> Subscription:
    """Force a subject's subscription to the named plan, clearing the
    grandfathered window so quota tests see real limits."""
    sub = subject.subscription
    sub.plan_slug = plan_slug
    sub.status = SubscriptionStatus.ACTIVE
    sub.grandfathered_until = None
    sub.save()
    return sub


def topup_wallet(subject: BillingSubject, credits: int) -> CreditWallet:
    wallet = subject.wallet
    wallet.purchased_balance = credits
    wallet.save()
    return wallet


def publish_price(
    plan_slug: str, interval: str, external_id: str, *, provider: str = 'stripe', currency: str = 'usd', kind: str = 'plan',
):
    """A vendor price for the plan (or its extra seat), as `PlanPriceSync`
    would have published it."""
    from apps.billing.models import PlanPrice, ProviderPrice

    plan_price = PlanPrice.objects.get(plan__slug=plan_slug, interval=interval, currency=currency, kind=kind)
    return ProviderPrice.objects.create(
        plan_price=plan_price, provider=provider, external_id=external_id, amount_minor=plan_price.amount_minor,
    )


def set_live_preview_limit(plan_slug: str, value: int | None) -> None:
    """Change how many previews a plan keeps up at once, as staff would in
    the console. None is unlimited."""
    from apps.billing.models import Plan

    Plan.objects.filter(slug=plan_slug).update(max_live_previews=value)


def subject_of(organization) -> BillingSubject:
    return BillingSubjectService().for_organization(organization)


def expire_workspace(organization) -> None:
    """End the workspace's trial without a plan."""
    from apps.billing.enums import SubscriptionStatus
    from apps.billing.models import Subscription

    Subscription.objects.filter(organization=organization).update(status=SubscriptionStatus.EXPIRED)


def invoice_line(amount: int, *, proration: bool, description: str = '') -> dict:
    """A line of a Stripe invoice preview, as the API version we pin sends it."""
    return {
        'amount': amount,
        'description': description,
        'parent': {'type': 'subscription_item_details', 'subscription_item_details': {'proration': proration}},
    }


def invoice_previews(*, now: dict, regular: dict):
    """A stand-in for `stripe.Invoice.create_preview`: the invoice a change
    makes if paid now, or the next regular one."""
    def preview(**kwargs) -> dict:
        return now if kwargs['subscription_details']['proration_behavior'] == 'always_invoice' else regular
    return preview

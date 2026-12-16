"""`Subscription` — the active plan for a billing subject.

A billing subject is either a `CustomUser` or an `Organization`.
Exactly one of `user` / `organization` is set; the DB check constraint
enforces it. There is intentionally no
shared parent table for billing subjects — the dual-FK shape keeps
queries one-hop and avoids polymorphic abstraction overhead.

A subscription row is the single canonical state. Provider data
(Stripe/Paystack/Flutterwave customer + subscription ids) lives on
the same row, written exclusively by `SubscriptionSyncService` in
response to webhooks. Nothing else writes provider fields.
"""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.billing.enums import PaymentProvider, SubscriptionStatus


class SubscriptionManager(models.Manager):
    def plan_billed(self):
        """Subscriptions of workspaces that pay by plan, leaving out the kinds that pay only with credits."""
        from apps.billing.mode import CREDIT_KINDS

        return self.exclude(organization__kind__in=CREDIT_KINDS)

    def get_for_subject(self, subject, *, lock: bool = False) -> 'Subscription':
        """Resolve the subscription row for a billing subject. Every
        row lives on an organization; pass `lock=True` inside
        `transaction.atomic()` to take a row-level lock — used by
        `SubscriptionSyncService` so concurrent webhooks for the same
        subscription serialise."""
        qs = self.select_for_update() if lock else self.get_queryset()
        return qs.get(organization=subject.organization)


class Subscription(BaseModel):
    organization = models.OneToOneField(
        'organizations.Organization',
        on_delete=models.CASCADE,
        related_name='subscription',
    )

    #: A `Plan.slug`; checked on save, and a plan in use can't be removed.
    plan_slug = models.CharField(max_length=40)
    status = models.CharField(
        max_length=20,
        choices=SubscriptionStatus.choices,
        default=SubscriptionStatus.ACTIVE,
    )

    # Period bounds. Trial subscriptions leave these null since there's
    # no billing cycle; monthly usage counters bucket by calendar month.
    current_period_start = models.DateTimeField(null=True, blank=True)
    current_period_end = models.DateTimeField(null=True, blank=True)

    cancel_at_period_end = models.BooleanField(default=False)
    trial_end = models.DateTimeField(null=True, blank=True)

    # Grace window for over-cap subjects after a plan's live-preview
    # limit changes downward. QuotaService.require_under skips the cap
    # while this is set and in the future.
    grandfathered_until = models.DateTimeField(null=True, blank=True)

    #: Seats bought beyond the plan's own, on the vendor subscription:
    #: learners or developers. Usable as soon as they are added.
    extra_seats = models.PositiveIntegerField(default=0)
    #: Of `extra_seats`, those a payment has covered: only these bring
    #: credits. Never more than `extra_seats`.
    paid_extra_seats = models.PositiveIntegerField(default=0)

    # Provider data. Blank on a trial; populated by SubscriptionSyncService
    # once a paid Checkout completes. `provider` records which provider
    # the customer signed up through — subsequent operations route via
    # the registry.
    provider = models.CharField(
        max_length=20, choices=PaymentProvider.choices, blank=True,
    )
    #: When a trial ended without a plan; how long its previews are kept counts from here.
    expired_at = models.DateTimeField(null=True, blank=True)
    #: The vendor price the vendor subscription is on. Retired by a price
    #: change, it is moved to the new one a week before renewal.
    provider_price = models.ForeignKey(
        'billing.ProviderPrice', null=True, blank=True, on_delete=models.SET_NULL, related_name='subscriptions',
    )
    provider_customer_id = models.CharField(max_length=255, blank=True)
    provider_subscription_id = models.CharField(max_length=255, blank=True)

    objects = SubscriptionManager()

    #: The states a plan's benefits hold in: its credits, its seats and its
    #: top-up discount. Past due keeps them through its grace window,
    #: after which writes are refused anyway.
    BENEFIT_STATUSES = frozenset({SubscriptionStatus.TRIALING, SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE})

    @property
    def gives_plan_benefits(self) -> bool:
        """An expired, canceled or unpaid subscription gives nothing of its plan."""
        return self.status in self.BENEFIT_STATUSES

    @property
    def has_provider_subscription(self) -> bool:
        """Whether a vendor holds a subscription to change in place. A
        trial, or a plan set without checkout, has none: choosing a plan
        goes through checkout, which creates it."""
        return bool(self.provider_subscription_id) and self.status != SubscriptionStatus.TRIALING

    @property
    def billing_provider(self) -> str:
        """The provider that bills it: the vendor holding it, or the
        deployment's default for one no vendor holds yet."""
        from django.conf import settings

        return self.provider or settings.DEFAULT_PAYMENT_PROVIDER

    @property
    def billing_interval(self) -> str | None:
        """How often the vendor bills it, `month` or `year`; None without a price."""
        return self.provider_price.plan_price.interval if self.provider_price_id else None

    def provider_can(self, capability: str) -> bool:
        """Whether the provider billing it has a capability flag set, such as
        `CANCELS_NOW`. A manual sale has no vendor to limit it."""
        from apps.billing.providers import provider_class, registered_providers

        if self.billing_provider not in registered_providers():
            return True
        return bool(getattr(provider_class(self.billing_provider), capability, True))

    def move_to_free_plan(self, slug: str) -> None:
        """On the workspace kind's free plan once a trial or a paid plan has ended:
        active, with nothing left of the trial, the vendor's subscription or its extra seats."""
        self.plan_slug = slug
        self.status = SubscriptionStatus.ACTIVE
        self.provider_subscription_id = ''
        self.provider_price = None
        self.current_period_start = None
        self.current_period_end = None
        self.cancel_at_period_end = False
        self.expired_at = None
        self.trial_end = None
        self.set_extra_seats(0)

    def set_extra_seats(self, quantity: int, *, paid: bool = False) -> None:
        """Fewer seats take their credits with them at once. More wait for
        a payment, `mark_seats_paid`, unless the change itself was `paid`:
        then the seats it adds bring theirs now, and seats already waiting
        still wait."""
        added = max(0, quantity - self.extra_seats)
        self.extra_seats = quantity
        self.paid_extra_seats = min(self.paid_extra_seats + (added if paid else 0), quantity)

    def mark_seats_paid(self) -> None:
        """A payment covered every seat on the subscription."""
        self.paid_extra_seats = self.extra_seats

    def __str__(self) -> str:
        return f'Subscription({self.organization.slug}, {self.plan_slug}/{self.status})'

    def save(self, *args, **kwargs) -> None:
        from apps.billing.plans import PlanCatalog

        PlanCatalog.get(self.plan_slug)
        super().save(*args, **kwargs)

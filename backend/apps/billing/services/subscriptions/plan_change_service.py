"""`PlanChangeService` — quoting and making a plan/interval change on the
vendor subscription, whichever vendor holds it.

What is owed today is paid first, on the vendor's checkout page, so the
buyer sees and approves every charge: the result carries that page and
the change is made once it is paid (`subscription_from_checkout`). A
change owing nothing today is made at once. Local `Subscription` rows
do NOT update here: the vendor's events, through
`SubscriptionSyncService`, keep it the source of truth.
"""

from __future__ import annotations

from dataclasses import replace

from apps.billing.exceptions import NoProviderSubscription
from apps.billing.plans import PlanCatalog
from apps.billing.providers import SubscriptionBilling
from apps.billing.providers.base import ProrationPreview, SubscriptionChange
from apps.billing.services.seats.extra_seats import ExtraSeats
from apps.billing.services.seats.extra_trials import ExtraTrials
from apps.billing.services.seats.seat_sale import SeatSale
from apps.billing.services.subjects.billing_subject import BillingSubject
from apps.billing.services.subscriptions.plan_change_target import PlanChangeTarget
from apps.organizations.workspace import Workspace

__all__ = ['PlanChangeService']


class PlanChangeService:
    def preview(
        self, *, subject: BillingSubject, plan_slug: str, interval: str, extra_seats: int | None = None,
    ) -> ProrationPreview:
        """What changing now charges today and the payment after. Trials
        bought with a plan are paid apart, so they quote nothing."""
        target = self._target(subject, plan_slug, interval, extra_seats)
        return target.provider.preview_subscription_change(**target.terms)

    def change(
        self,
        *,
        subject: BillingSubject,
        plan_slug: str,
        interval: str,
        extra_seats: int | None = None,
        success_url: str = '',
        cancel_url: str = '',
    ) -> SubscriptionChange:
        """`extra_seats` go on the new plan, or as many as now when None.
        For trials they are paid apart once the plan applies: the result
        then carries where to pay, coming back to `success_url` or
        `cancel_url`."""
        target = self._target(subject, plan_slug, interval, extra_seats)
        due = target.provider.preview_subscription_change(**target.terms).prorated_amount_cents
        if due > 0:
            url = target.provider.create_plan_change_session(
                **target.terms, amount_usd_cents=due, success_url=success_url or Workspace(subject.organization).app_url,
            )
            return SubscriptionChange(applied=False, payment_url=url)
        change = target.provider.apply_subscription_change(**target.terms)
        if ExtraSeats.is_one_off(subject.organization) and extra_seats and change.applied:
            url = ExtraTrials().session(
                SeatSale(subject=subject, plan=target.plan), extra_seats, success_url=success_url, cancel_url=cancel_url,
            )
            return replace(change, trials_payment_url=url)
        return change

    @staticmethod
    def _target(subject: BillingSubject, plan_slug: str, interval: str, extra_seats: int | None) -> PlanChangeTarget:
        plan = PlanCatalog.require_for_sale(plan_slug, subject.organization.kind)
        if not subject.subscription.has_provider_subscription:
            raise NoProviderSubscription()
        seats = ExtraSeats()
        if extra_seats is not None:
            seats.check_for_plan(subject.organization, plan, extra_seats)
        return PlanChangeTarget(
            plan=plan,
            provider=SubscriptionBilling.for_subscription(subject.subscription),
            terms={
                'subject': subject, 'plan_slug': plan_slug, 'interval': interval,
                'extra_seats': None if seats.is_one_off(subject.organization) else extra_seats,
            },
        )

"""`ManualSubscription` — a workspace put on a plan by staff, with no checkout and no vendor subscription.

For a plan paid out of band, or given. The workspace gets the plan's credits, seats and previews for the months
asked, with `users` seats in all: the plan's own and, beyond them, extra seats counted as paid so they bring their
credits too. Nothing charges for it or renews it, and nothing ends it when the period does.
"""

from __future__ import annotations

from datetime import datetime

from dateutil.relativedelta import relativedelta
from django.db import transaction
from django.utils import timezone

from apps.billing.enums import SubscriptionStatus
from apps.billing.exceptions import ExtraSeatsRefused
from apps.billing.models import Subscription
from apps.billing.plans import PlanCatalog
from apps.billing.services.seats.extra_seats import ExtraSeats
from apps.billing.services.seats.seat_usage import SeatUsage
from apps.billing.services.subjects.billing_subject_service import BillingSubjectService
from apps.billing.services.subscriptions.manual_subscription_result import ManualSubscriptionResult
from apps.billing.services.subscriptions.subscription_provisioner import SubscriptionProvisioner

__all__ = ['ManualSubscription']


class ManualSubscription:
    @transaction.atomic
    def subscribe(
        self, organization, *, plan_slug: str, users: int | None = None, months: int = 1, now: datetime | None = None,
    ) -> ManualSubscriptionResult:
        """`CreditOnlyWorkspace` for a workspace that pays only with credits, `PlanNotForWorkspace` for another kind's
        plan, `ExtraSeatsRefused` for seats the plan can't hold, and
        `ValueError` while a vendor subscription is live, since the vendor's next event would overwrite this."""
        plan = PlanCatalog.require_offered_to(plan_slug, organization.kind)
        extra = self._extra_seats(organization, plan, users)
        subject = BillingSubjectService().for_organization(organization)
        SubscriptionProvisioner().ensure_subscription_shell(subject, welcome_credits=False)
        sub = Subscription.objects.select_for_update().get(organization=organization)
        if sub.has_provider_subscription and sub.gives_plan_benefits:
            raise ValueError(
                f'{organization.slug} pays through {sub.provider or "a vendor"} ({sub.provider_subscription_id}). '
                'Cancel that subscription first.'
            )

        start = now or timezone.now()
        sub.plan_slug = plan.slug
        sub.status = SubscriptionStatus.ACTIVE
        sub.current_period_start, sub.current_period_end = start, start + relativedelta(months=months)
        sub.cancel_at_period_end = False
        sub.trial_end = sub.expired_at = sub.grandfathered_until = None
        sub.provider, sub.provider_subscription_id, sub.provider_price = '', '', None
        sub.extra_seats = extra
        sub.mark_seats_paid()
        sub.save()

        usage = SeatUsage(sub)
        return ManualSubscriptionResult(
            subscription=sub, seats=usage.included(organization), seats_taken=usage.taken(organization),
        )

    @staticmethod
    def _extra_seats(organization, plan, users: int | None) -> int:
        if users is None:
            return 0
        if not plan.has_seats:
            raise ExtraSeatsRefused(f'{plan.name} has no seats to set.')
        extra = max(0, users - plan.included_seats)
        if ExtraSeats.is_one_off(organization):
            if extra:
                raise ExtraSeatsRefused(
                    f'{plan.name} includes {plan.included_seats} trials a month; extra trials are bought per month.'
                )
            return 0
        ExtraSeats().check_for_plan(organization, plan, extra)
        ExtraSeats.refuse_below_seats_in_use(organization, plan, extra)
        return extra

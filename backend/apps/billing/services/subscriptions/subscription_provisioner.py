"""`SubscriptionProvisioner`: a new workspace's subscription and credit wallet. Safe to run again."""

from __future__ import annotations

from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from apps.billing.enums import CreditTransactionKind
from apps.billing.mode import is_credit_kind, is_credit_mode
from apps.billing.models import CreditWallet, Subscription, TrialSettings
from apps.billing.plans import get_plan
from apps.billing.services.credits.credit_wallet_ledger import CreditWalletLedger
from apps.billing.services.subjects.billing_subject import BillingSubject
from apps.billing.services.subscriptions.starting_plan import StartingPlan
from utils.pricing import SIGNUP_WELCOME_CREDITS

__all__ = ['SubscriptionProvisioner']

#: How long a workspace older than the plan limits is let past them.
GRANDFATHER_WINDOW = timedelta(days=30)


class SubscriptionProvisioner:
    @transaction.atomic
    def ensure_subscription_shell(
        self,
        subject: BillingSubject,
        *,
        grandfather: bool = False,
        plan_slug: str | None = None,
        welcome_credits: bool = True,
    ) -> Subscription:
        """On its `StartingPlan`, or trialing `plan_slug` when one is
        named. `welcome_credits` is False for a person's second workspace
        and after, so only their first is funded."""
        organization = subject.organization
        defaults: dict = {}
        if not subject.has_subscription:
            defaults = (
                StartingPlan.trialing(get_plan(plan_slug).slug, TrialSettings.length_for(organization.kind))
                if plan_slug else StartingPlan.for_organization(organization)
            )
        if grandfather:
            defaults['grandfathered_until'] = timezone.now() + GRANDFATHER_WINDOW
        sub, _ = Subscription.objects.get_or_create(organization=organization, defaults=defaults)
        _, wallet_created = CreditWallet.objects.get_or_create(organization=organization)
        if wallet_created and welcome_credits:
            self._add_welcome_credits(organization, get_plan(sub.plan_slug))
        return sub

    @staticmethod
    def _add_welcome_credits(organization, plan) -> None:
        """Where the deployment runs on credits, the wallet is all a new
        workspace has to spend. On plans its plan's credits cover it, and
        a kind that pays only with credits starts with none either way."""
        if not is_credit_mode() or is_credit_kind(organization.kind) or SIGNUP_WELCOME_CREDITS <= 0:
            return
        CreditWalletLedger(organization).add(
            SIGNUP_WELCOME_CREDITS, kind=CreditTransactionKind.ADJUSTMENT, reason=f'Welcome credits ({plan.name} trial)',
        )

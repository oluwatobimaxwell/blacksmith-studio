"""Celery tasks — dunning, trial-ending sweep, cancellation email.

Tasks are thin: re-fetch the row by id, build the right email class,
call `.send()`. Keeping the work outside the request / webhook cycle
so a slow SMTP doesn't block API responses or webhook 200s.
"""

from __future__ import annotations

import logging
from datetime import timedelta

from celery import shared_task
from django.db.models import F
from django.utils import timezone

from apps.organizations.workspace import Workspace

from apps.billing.emails import DunningEmail, SubscriptionCanceledEmail, TrialEndingEmail
from apps.billing.mode import is_plan_mode, is_plan_mode_for, is_usage_mode
from apps.billing.models import Invoice, Subscription
from apps.billing.services import BillingSubject, BillingSubjectService
from apps.billing.services.subscriptions.free_plan import FreePlan

logger = logging.getLogger(__name__)


def _audit_billing_event(*, subject: BillingSubject, event, context: dict) -> None:
    """Fan a billing event out to `apps.notifications` for audit +
    inbox visibility. Solo workspaces (owner-only) route to the
    owner; shared workspaces skip (there's no single natural
    recipient for a workspace-wide billing event today). Dispatch is
    best-effort — billing must not break on a notifications outage."""
    from apps.organizations.enums import ManagerStatus
    from apps.organizations.models import OrganizationManager
    org = subject.organization
    if org.created_by is None:
        return
    is_solo = not OrganizationManager.objects.filter(
        organization=org, status=ManagerStatus.ACTIVE,
    ).exclude(user_id=org.created_by_id).exists()
    if not is_solo:
        return
    user = org.created_by
    try:
        from apps.notifications.services import NotificationDispatcher
    except ImportError:
        return
    try:
        NotificationDispatcher().dispatch(
            user=user,
            event=event,
            subject_id=context.get('subject_id', ''),
            context={**context, 'organization_id': str(org.id), 'billing_url': Workspace(org).billing_url()},
        )
    except Exception:  # noqa: BLE001
        logger.exception(
            'notifications fold failed for event=%s user=%s',
            event, getattr(user, 'pk', None),
        )

# Days before `trial_end` at which the trial-ending email fires.
TRIAL_ENDING_NOTICE_DAYS = 3


def _subject_for(sub: Subscription) -> BillingSubject:
    return BillingSubjectService().for_organization(sub.organization)


# ── triggered ──────────────────────────────────────────────────────────

@shared_task
def dunning_notice_email(invoice_id: str, *, day: int = 1) -> None:
    """Fired from the `invoice_payment_failed` handler. `day` lets the
    handler (or a future retry-cadence orchestrator) escalate copy
    across day-1, day-3, day-7 notices.

    Credit-mode workspaces have no recurring bill to fail, so this
    task no-ops when the wallet mode is active — defensive against
    stray Stripe webhooks that might still arrive for legacy plan
    subscriptions.
    """
    invoice = (
        Invoice.objects
        .select_related('organization', 'subscription')
        .filter(pk=invoice_id)
        .first()
    )
    if invoice is None or invoice.subscription is None or not is_plan_mode_for(invoice.organization):
        return
    subject = _subject_for(invoice.subscription)
    # Audit FIRST so the ledger row + inbox entry land even if SMTP
    # is unreachable. Dispatch is best-effort and never raises.
    from apps.notifications.enums import NotificationEvent
    event = (
        NotificationEvent.PAYMENT_FAILED if day <= 1
        else NotificationEvent.PAYMENT_FAILED_REMINDER
    )
    _audit_billing_event(
        subject=subject,
        event=event,
        context={
            'subject_id': f'{invoice.pk}:day-{day}',
            'invoice_id': str(invoice.pk),
            'day': day,
            'invoice_hosted_url': invoice.hosted_invoice_url,
            'plan_label': getattr(invoice.subscription, 'plan_label', ''),
        },
    )
    DunningEmail(
        subject=subject,
        day=day,
        invoice_hosted_url=invoice.hosted_invoice_url,
    ).send()


@shared_task
def subscription_canceled_email(subscription_id: str) -> None:
    """Fired from `subscription_updated` when status flips to
    `canceled`. The sync service compares the old vs new status before
    dispatching so this only sends once per cancellation event.

    Credit-mode workspaces don't hold subscriptions, so this task
    no-ops in credit mode.
    """
    sub = (
        Subscription.objects
        .select_related('organization')
        .filter(pk=subscription_id)
        .first()
    )
    if sub is None or not is_plan_mode_for(sub.organization):
        return
    subject = _subject_for(sub)
    from apps.notifications.enums import NotificationEvent
    _audit_billing_event(
        subject=subject,
        event=NotificationEvent.SUBSCRIPTION_CANCELLED,
        context={
            'subject_id': str(sub.pk),
            'subscription_id': str(sub.pk),
            'plan_label': getattr(sub, 'plan_label', ''),
        },
    )
    SubscriptionCanceledEmail(subject=subject).send()


# ── periodic (Celery Beat) ─────────────────────────────────────────────

@shared_task
def trial_ending_email_sweep() -> None:
    """Daily sweep — emails every subscription whose `trial_end` falls
    inside the notice window (today through today + 3 days).

    Idempotency: Stripe is the source of truth for trial state. If
    this task double-fires on a given day, the customer gets two
    identical emails — acceptable. Avoiding it would mean tracking
    sent timestamps locally, which the spec doesn't ask for.

    Credit mode: workspaces don't hold subscriptions or trials, so
    the sweep no-ops. Cheap to run every day either way, but no work
    to do.
    """
    if not is_plan_mode():
        return
    now = timezone.now()
    window_end = now + timedelta(days=TRIAL_ENDING_NOTICE_DAYS)
    subs = (
        Subscription.objects.plan_billed()
        .select_related('organization')
        .filter(status='trialing', trial_end__gte=now, trial_end__lte=window_end)
    )
    today_bucket = now.strftime('%Y-%m-%d')
    for sub in subs:
        try:
            days_remaining = max((sub.trial_end - now).days, 0)
            subject = _subject_for(sub)
            # Audit first so the inbox row + ledger entry land even
            # if the SMTP send below raises.
            from apps.notifications.enums import NotificationEvent
            _audit_billing_event(
                subject=subject,
                event=NotificationEvent.TRIAL_ENDING,
                context={
                    'subject_id': f'{sub.pk}:{today_bucket}',
                    'subscription_id': str(sub.pk),
                    'days_remaining': days_remaining,
                    'plan_label': getattr(sub, 'plan_label', ''),
                    'free_plan_label': getattr(FreePlan.after_trial(sub), 'name', ''),
                },
            )
            TrialEndingEmail(
                subject=subject,
                days_remaining=days_remaining,
            ).send()
        except Exception as exc:  # noqa: BLE001
            logger.exception(
                'trial_ending_email failed for subscription %s: %s',
                sub.pk, exc,
            )


@shared_task(name='billing.low_balance_alert_sweep', ignore_result=True)
def low_balance_alert_sweep() -> dict[str, int]:
    """Every ~30 min — alert orgs whose spendable credits (plan credits
    left plus bought ones) have fallen below their configured threshold (and haven't been alerted
    yet this crossing). The one-shot guard on the wallet keeps it from
    re-firing until the balance is topped up."""
    from apps.billing.models import CreditWallet
    from apps.billing.services.credits.low_balance_alert_service import LowBalanceAlertService

    # Nothing is bought on a usage deployment, so there is no balance to run low.
    if is_usage_mode():
        return {'wallets_alerted': 0}

    wallets = (
        CreditWallet.objects
        .select_related('organization')
        .filter(
            low_balance_threshold__gt=0,
            # What can be spent is never below the bought balance, so a
            # wallet bought above the threshold can't be low.
            purchased_balance__lt=F('low_balance_threshold'),
            low_balance_alerted_at__isnull=True,
        )
    )
    service = LowBalanceAlertService()
    sent = 0
    for wallet in wallets:
        try:
            if service.alert(wallet):
                sent += 1
        except Exception:  # noqa: BLE001
            logger.exception(
                'low_balance_alert_sweep failed for wallet %s', wallet.pk,
            )
    return {'wallets_alerted': sent}


@shared_task(name='billing.price_change_rollout', ignore_result=True)
def price_change_rollout() -> dict[str, int]:
    """Daily: move subscriptions on a retired plan price to the new one a
    week before they renew, and tell them. See `PriceChangeRollout`."""
    from apps.billing.services import PriceChangeRollout

    return {'moved': len(PriceChangeRollout().run())}


@shared_task(name='billing.trial_expiry_sweep', ignore_result=True)
def trial_expiry_sweep() -> dict[str, int]:
    """Hourly: trials past their end without a plan become expired. See
    `TrialExpiry`."""
    from apps.billing.services import TrialExpiry

    return {'expired': len(TrialExpiry().run())}


@shared_task(name='billing.subscription_end_sweep', ignore_result=True)
def subscription_end_sweep() -> dict[str, int]:
    """Hourly: cancelled subscriptions from a vendor that sends no event
    when they end are read again once their period is over. See
    `SubscriptionEndSweep`."""
    from apps.billing.services import SubscriptionEndSweep

    return {'ended': len(SubscriptionEndSweep().run())}

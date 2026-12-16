"""Billing lifecycle emails — dunning, trial-ending, cancellation
confirmation.

Each class takes a `subject` (BillingSubject) and resolves the
recipient address itself. Every subject carries an `organization`
(the workspace); auto-created workspaces mirror the owner's email
onto `billing_email` on creation, explicitly-created workspaces get
the value from the admin's setup form.

Every message ships as a multipart email — HTML branded via the
shared `notifications/email/base.html` (same visual language as the
notification and academy emails) plus a plain-text alternative for
clients that don't render HTML.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from django.core.mail import EmailMessage
from django.template.loader import render_to_string

from utils.long_date import long_date
from utils.money import Money
from utils.plural import plural

from apps.billing.plans import get_plan
from apps.notifications.emails.email_product import EmailProduct
from apps.billing.services import BillingSubject
from apps.billing.services.subscriptions.free_plan import FreePlan
from apps.billing.utils import plan_allowance


def _is_solo_workspace(org) -> bool:
    """A workspace with no other active managers — the owner is the
    only natural recipient, so email copy can salute them directly
    by first name."""
    from apps.organizations.enums import ManagerStatus
    from apps.organizations.models import OrganizationManager
    return (
        org.created_by is not None
        and not OrganizationManager.objects.filter(
            organization=org, status=ManagerStatus.ACTIVE,
        ).exclude(user_id=org.created_by_id).exists()
    )


@dataclass(frozen=True)
class _BillingEmail:
    subject: BillingSubject

    def _to(self) -> str:
        return self.subject.organization.billing_email

    def _label(self) -> str:
        """Human-readable name for the subject — used in copy.
        Solo workspaces (owner-only) get the owner's first name so
        the copy stays direct; shared workspaces get the workspace
        name."""
        org = self.subject.organization
        if _is_solo_workspace(org):
            first = (org.created_by.first_name or '').strip()
            return first or org.billing_email or org.name
        return org.name

    def _from(self) -> str:
        return EmailProduct.opening(self._billing_url()).sender

    def _billing_url(self, page: str = '') -> str:
        from apps.organizations.workspace import Workspace

        return Workspace(self.subject.organization).billing_url(page)

    def _send(self, *, subject: str, body: str, html: str | None = None) -> None:
        from apps.users.services import LeavingAccounts

        # An account set to be deleted gets nothing more.
        if LeavingAccounts.leaving_emails([self._to()]):
            return
        # `body` is always the plain-text alternative; pass `html` to
        # ship a branded multipart email (the text stays as fallback).
        if html is not None:
            from django.core.mail import EmailMultiAlternatives

            message = EmailMultiAlternatives(
                subject=subject, body=body,
                from_email=self._from(), to=[self._to()],
            )
            message.attach_alternative(html, 'text/html')
            message.send(fail_silently=False)
            return
        EmailMessage(
            subject=subject, body=body,
            from_email=self._from(), to=[self._to()],
        ).send(fail_silently=False)


@dataclass(frozen=True)
class DunningEmail(_BillingEmail):
    """Sent after `invoice.payment_failed`. `day` is the reminder
    cadence — day 1, day 3, day 7 — so the copy can escalate."""
    day: int = 1
    invoice_hosted_url: str = ''

    def send(self) -> None:
        plan = self.subject.subscription.plan_slug
        subject = f"Payment failed for {plan} — action needed"
        is_final = self.day >= 7
        cta_url = self.invoice_hosted_url or (
            self._billing_url()
        )
        cta_label = 'View invoice' if self.invoice_hosted_url else 'Update payment method'
        summary_rows = [
            {'label': 'Plan', 'value': plan, 'mono': True},
            {'label': 'Reminder', 'value': f'Day {self.day}', 'mono': True},
            {
                'label': 'Workspace',
                'value': self.subject.organization.name,
                'mono': False,
            },
        ]
        body_lines = [
            f"Hi {self._label()},",
            '',
            f"Your most recent payment for the {plan} plan didn't go "
            f"through. We'll keep trying for the next few days, but "
            f"please update your payment method to avoid losing access.",
        ]
        if self.invoice_hosted_url:
            body_lines += ['', f'View the invoice: {self.invoice_hosted_url}']
        if is_final:
            body_lines += [
                '',
                'This is the final reminder — your plan moves into '
                'read-only mode after day 3 past-due and stays there '
                'until the payment is resolved.',
            ]
        html = render_to_string(
            'notifications/email/dunning.html',
            {
                'site_url': self._billing_url(),
                'greeting_name': self._label(),
                'plan': plan,
                'is_final_reminder': is_final,
                'cta_url': cta_url,
                'cta_label': cta_label,
                'summary_rows': summary_rows,
            },
        )
        self._send(
            subject=subject, body='\n'.join(body_lines), html=html,
        )


@dataclass(frozen=True)
class TrialEndingEmail(_BillingEmail):
    """Sent ~3 days before `subscription.trial_end`. One per
    subscription per trial; the sweep filters to today's window.

    Says what actually happens next, which depends on the workspace: a
    card on file carries the plan on, a kind with a free plan moves to
    it and keeps working, and the rest go read-only until a plan is
    chosen. Mirrors `TrialExpiry`."""
    days_remaining: int = 0

    def _after_trial(self) -> dict[str, str]:
        subscription = self.subject.subscription
        if subscription.provider_subscription_id:
            plan = get_plan(subscription.plan_slug).name
            return {
                'preheader': f'Your {plan} plan starts automatically when it ends.',
                'sentence': f'Your {plan} plan starts automatically when it ends, using the payment method you added.',
                'row': f'{plan} plan',
                'cta_label': 'Manage billing',
                'cta_page': '',
            }
        free = FreePlan.after_trial(subscription)
        if free:
            return {
                'preheader': f'After that you move to the {free.name} plan and can keep working.',
                'sentence': (
                    f"You don't need to do anything to keep going. When it ends, your workspace moves to the "
                    f"{free.name} plan and everything you have made stays. The {free.name} plan comes with "
                    f"{plan_allowance(free)}. Choose a paid plan if you need more."
                ),
                'row': f'{free.name} plan',
                'cta_label': 'See plans',
                'cta_page': 'plans',
            }
        return {
            'preheader': 'Choose a plan to keep your workspace working.',
            'sentence': (
                'When it ends, your work stays and you can still read it, but nothing new starts until you '
                'choose a plan.'
            ),
            'row': 'Read-only until you choose a plan',
            'cta_label': 'Choose a plan',
            'cta_page': 'plans',
        }

    def send(self) -> None:
        subscription = self.subject.subscription
        after = self._after_trial()
        days = plural(self.days_remaining, 'day')
        ends = long_date(subscription.trial_end) if subscription.trial_end else ''
        when = f'on {ends}' if ends else f'in {days}'
        cta_url = self._billing_url(after['cta_page'])
        subject = f'Your free trial ends in {days}'
        summary_rows = [
            {'label': 'Workspace', 'value': self.subject.organization.name, 'mono': False},
            {'label': 'Trial ends', 'value': ends or days, 'mono': True},
            {'label': 'After the trial', 'value': after['row'], 'mono': False},
        ]
        body = (
            f"Hi {self._label()},\n\n"
            f"Your free trial ends {when}. {after['sentence']}\n\n"
            f"{after['cta_label']}: {cta_url}"
        )
        html = render_to_string(
            'notifications/email/trial_ending.html',
            {
                'site_url': self._billing_url(),
                'greeting_name': self._label(),
                'subject_line': subject,
                'preheader': after['preheader'],
                'when': when,
                'after_trial': after['sentence'],
                'days': days,
                'cta_url': cta_url,
                'cta_label': after['cta_label'],
                'summary_rows': summary_rows,
            },
        )
        self._send(subject=subject, body=body, html=html)


@dataclass(frozen=True)
class LowBalanceEmail(_BillingEmail):
    """Sent when an org's purchased credit balance falls below its
    configured low-balance threshold. One per crossing — re-armed when
    the wallet is topped up."""
    balance: int = 0
    threshold: int = 0

    def send(self) -> None:
        org = self.subject.organization
        cta_url = self._billing_url()
        body = (
            f"Hi {self._label()},\n\n"
            f"Your workspace has {self.balance} AI credits left, below "
            f"your alert threshold of {self.threshold}. Buy more credits "
            f"to keep your team working — credits never expire.\n\n"
            f"Buy credits: {cta_url}"
        )
        html = render_to_string(
            'notifications/email/low_balance.html',
            {
                'site_url': self._billing_url(),
                'greeting_name': self._label(),
                'balance': self.balance,
                'threshold': self.threshold,
                'cta_url': cta_url,
                'cta_label': 'Buy credits',
                'summary_rows': [
                    {
                        'label': 'Credits remaining',
                        'value': self.balance,
                        'mono': True,
                    },
                    {
                        'label': 'Alert threshold',
                        'value': self.threshold,
                        'mono': True,
                    },
                    {'label': 'Workspace', 'value': org.name, 'mono': False},
                ],
            },
        )
        self._send(
            subject='Your AI credit balance is running low',
            body=body,
            html=html,
        )


@dataclass(frozen=True)
class SubscriptionCanceledEmail(_BillingEmail):
    """Sent when the subscription transitions to `canceled`. Hits
    either an immediate cancel or a `cancel_at_period_end` flip
    completing — the provider event drives it either way."""

    def send(self) -> None:
        plan = self.subject.subscription.plan_slug
        cta_url = self._billing_url()
        summary_rows = [
            {'label': 'Plan', 'value': plan, 'mono': True},
            {'label': 'Status', 'value': 'Canceled', 'mono': True},
            {
                'label': 'Workspace',
                'value': self.subject.organization.name,
                'mono': False,
            },
        ]
        body = (
            f"Hi {self._label()},\n\n"
            f"Your {plan} subscription has been canceled. Your existing "
            f"work is preserved, and you can resubscribe at any time.\n\n"
            f"Resubscribe: {cta_url}"
        )
        html = render_to_string(
            'notifications/email/subscription_canceled.html',
            {
                'site_url': self._billing_url(),
                'greeting_name': self._label(),
                'plan': plan,
                'cta_url': cta_url,
                'cta_label': 'Resubscribe',
                'summary_rows': summary_rows,
            },
        )
        self._send(
            subject=f"Your {plan} subscription was canceled",
            body=body,
            html=html,
        )


@dataclass(frozen=True)
class PriceChangeEmail(_BillingEmail):
    """Sent as a subscription moves to its plan's new price, a week before
    the renewal that first charges it."""

    old: Any = None
    new: Any = None

    def send(self) -> None:
        subscription = self.subject.subscription
        plan = self.new.plan_price.plan.name
        currency = self.new.plan_price.currency
        renews = long_date(subscription.current_period_end) if subscription.current_period_end else 'your next renewal'
        old_amount = Money.format_minor(self.old.amount_minor, currency)
        new_amount = Money.format_minor(self.new.amount_minor, currency)
        cta_url = self._billing_url()
        summary_rows = [
            {'label': 'Plan', 'value': plan, 'mono': False},
            {'label': 'Now', 'value': old_amount, 'mono': True},
            {'label': f'From {renews}', 'value': new_amount, 'mono': True},
        ]
        body = (
            f"Hi {self._label()},\n\n"
            f"The {plan} price changes from {old_amount} to {new_amount}. "
            f"Your renewal on {renews} is the first charge at the new price. "
            f"Nothing else about your plan changes.\n\n"
            f"Review your plan: {cta_url}"
        )
        html = render_to_string(
            'notifications/email/plan_price_changing.html',
            {
                'site_url': self._billing_url(),
                'greeting_name': self._label(),
                'plan': plan,
                'old_amount': old_amount,
                'new_amount': new_amount,
                'renews': renews,
                'cta_url': cta_url,
                'cta_label': 'Review your plan',
                'summary_rows': summary_rows,
            },
        )
        self._send(subject=f'The {plan} price is changing', body=body, html=html)

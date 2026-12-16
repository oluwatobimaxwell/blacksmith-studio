"""Audit-only handlers for billing events.

Existing senders (`apps.billing.emails`) keep shipping the actual
email — these handlers exist so every billing-side notification
also lands in the inbox + audit log uniformly. `email_eligible=False`
keeps the dispatcher from double-sending.

Context shape per event is the bare minimum needed for the inbox
preview; full invoice/subscription detail stays in the existing
direct-email templates."""

from __future__ import annotations

from typing import Any

from utils.plural import plural

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.links import app_base
from apps.notifications.handlers.audit_only_base import AuditOnlyNotification
from apps.notifications.handlers.registry import register_handler


def _billing_url(context: dict[str, Any]) -> str:
    """The sender puts the workspace's billing link, on its own app, in the context."""
    return context.get('billing_url') or app_base()


@register_handler
class PaymentSucceededNotification(AuditOnlyNotification):
    event = NotificationEvent.PAYMENT_SUCCEEDED
    category = NotificationCategory.BILLING

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        plan = context.get('plan_label') or 'your plan'
        return {
            'title': f'Payment received for {plan}',
            'body': 'Your subscription is renewed and good to go.',
            'action_url': _billing_url(context),
        }


@register_handler
class PaymentFailedNotification(AuditOnlyNotification):
    event = NotificationEvent.PAYMENT_FAILED
    category = NotificationCategory.BILLING

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        plan = context.get('plan_label') or 'your plan'
        return {
            'title': f'Payment failed for {plan}',
            'body': (
                'We could not charge your card. Update your billing '
                'details to keep access running.'
            ),
            'action_url': _billing_url(context),
        }


@register_handler
class PaymentFailedReminderNotification(AuditOnlyNotification):
    event = NotificationEvent.PAYMENT_FAILED_REMINDER
    category = NotificationCategory.BILLING

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        day = int(context.get('day') or 0)
        return {
            'title': f'Still past due (day {day})' if day else 'Still past due',
            'body': (
                'Your subscription is still failing to charge — please '
                'update your card before access is suspended.'
            ),
            'action_url': _billing_url(context),
        }


@register_handler
class TrialEndingNotification(AuditOnlyNotification):
    event = NotificationEvent.TRIAL_ENDING
    category = NotificationCategory.BILLING

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        days = int(context.get('days_remaining') or 0)
        free_plan = context.get('free_plan_label') or ''
        return {
            'title': f"Your free trial ends in {plural(days, 'day')}" if days else 'Your free trial ends today',
            'body': (
                f'When it ends you move to the {free_plan} plan and can keep working. '
                'Choose a paid plan if you need more.'
                if free_plan else
                'Choose a plan to keep your workspace working after the trial.'
            ),
            'action_url': _billing_url(context),
        }


@register_handler
class SubscriptionCancelledNotification(AuditOnlyNotification):
    event = NotificationEvent.SUBSCRIPTION_CANCELLED
    category = NotificationCategory.BILLING

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        plan = context.get('plan_label') or 'your subscription'
        return {
            'title': f'{plan} cancelled',
            'body': (
                'Your subscription will end at the close of the '
                'current period. Reactivate any time from billing.'
            ),
            'action_url': _billing_url(context),
        }


@register_handler
class PlanChangedNotification(AuditOnlyNotification):
    event = NotificationEvent.PLAN_CHANGED
    category = NotificationCategory.BILLING

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        old_plan = context.get('old_plan_label') or 'your previous plan'
        new_plan = context.get('new_plan_label') or 'your new plan'
        return {
            'title': f'Plan changed: {old_plan} → {new_plan}',
            'body': (
                'Your subscription has switched plans. The new limits '
                'are live immediately.'
            ),
            'action_url': _billing_url(context),
        }


@register_handler
class LowBalanceWarningNotification(AuditOnlyNotification):
    event = NotificationEvent.LOW_BALANCE_WARNING
    category = NotificationCategory.BILLING

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        balance = int(context.get('balance') or 0)
        return {
            'title': f'AI credits running low ({balance} left)',
            'body': (
                'Your workspace is nearly out of AI credits. Buy more '
                'to avoid interrupting work.'
            ),
            'action_url': _billing_url(context),
        }

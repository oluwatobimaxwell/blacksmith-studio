"""Dunning, trial-ending, and cancellation email tasks."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.test import TestCase
from django.utils import timezone

from apps.billing.enums import SubscriptionStatus
from apps.billing.models import Invoice, Subscription
from apps.billing.services import BillingSubjectService
from apps.billing.tasks import (
    dunning_notice_email,
    subscription_canceled_email,
    trial_ending_email_sweep,
)
from apps.billing.__tests__.factories import make_user, upgrade_subject_to_plan


def _make_invoice(*, user, hosted_url: str = 'https://stripe.test/inv') -> Invoice:
    subject = BillingSubjectService().for_user_subject(user)
    upgrade_subject_to_plan(subject, 'max')
    return Invoice.objects.create(
        organization=subject.organization,
        subscription=subject.subscription,
        number='INV-001', status='open',
        amount_due_cents=1900, amount_paid_cents=0, currency='usd',
        hosted_invoice_url=hosted_url, pdf_url='',
        provider='stripe', provider_invoice_id='in_x',
    )


def _patch_send():
    return mock.patch('apps.billing.emails.EmailMessage.send')


class DunningNoticeEmailTests(TestCase):
    def test_sends_when_invoice_exists(self) -> None:
        invoice = _make_invoice(user=make_user(email='due@x.io'))
        with _patch_send() as send:
            dunning_notice_email(str(invoice.pk))
        send.assert_called_once()

    def test_silent_when_invoice_missing(self) -> None:
        with _patch_send() as send:
            dunning_notice_email('11111111-1111-1111-1111-111111111111')
        send.assert_not_called()

    def test_silent_when_invoice_has_no_subscription(self) -> None:
        invoice = _make_invoice(user=make_user(email='orphan@x.io'))
        invoice.subscription = None
        invoice.save()
        with _patch_send() as send:
            dunning_notice_email(str(invoice.pk))
        send.assert_not_called()

    def test_day_7_copy_includes_read_only_warning(self) -> None:
        invoice = _make_invoice(user=make_user(email='late@x.io'))
        captured: dict = {}

        def _capture(self, *args, **kwargs):
            captured['body'] = self.body

        with mock.patch(
            'apps.billing.emails.EmailMessage.send',
            new=_capture,
        ):
            dunning_notice_email(str(invoice.pk), day=7)
        self.assertIn('read-only', captured['body'])


class SubscriptionCanceledEmailTests(TestCase):
    def test_sends_when_subscription_exists(self) -> None:
        user = make_user(email='gone@x.io')
        subject = BillingSubjectService().for_user_subject(user)
        with _patch_send() as send:
            subscription_canceled_email(str(subject.subscription.pk))
        send.assert_called_once()

    def test_silent_when_subscription_missing(self) -> None:
        with _patch_send() as send:
            subscription_canceled_email('22222222-2222-2222-2222-222222222222')
        send.assert_not_called()


class TrialEndingEmailSweepTests(TestCase):
    def setUp(self) -> None:
        self.user_in_window = make_user(email='ending-soon@x.io')
        self.user_far_future = make_user(email='far@x.io')
        self.user_already_active = make_user(email='active@x.io')

        from apps.organizations.services import DefaultOrganizationService

        for u, status, trial_end in (
            (self.user_in_window, SubscriptionStatus.TRIALING, timezone.now() + timedelta(days=2)),
            (self.user_far_future, SubscriptionStatus.TRIALING, timezone.now() + timedelta(days=10)),
            (self.user_already_active, SubscriptionStatus.ACTIVE, timezone.now() + timedelta(days=2)),
        ):
            sub = Subscription.objects.get(
                organization=DefaultOrganizationService.ensure_for(u),
            )
            sub.status = status
            sub.trial_end = trial_end
            sub.save()

    def test_sweep_emails_only_subs_in_window(self) -> None:
        with _patch_send() as send:
            trial_ending_email_sweep()

        # Only the in-window trialing user gets emailed.
        self.assertEqual(send.call_count, 1)

    def test_sweep_swallows_per_subscription_errors(self) -> None:
        # If one send blows up, the sweep must keep going for the rest.
        with mock.patch(
            'apps.billing.emails.EmailMessage.send',
            side_effect=RuntimeError('SMTP down'),
        ):
            # No raise — task absorbs the error and logs it.
            trial_ending_email_sweep()

"""`InvoiceSyncService.sync_from_provider_event` — upsert + line items
+ subject resolution from local Subscription."""

from __future__ import annotations

from django.test import TestCase

from apps.billing.models import Invoice, InvoiceLineItem, Subscription
from apps.billing.providers.base import NormalizedEvent
from apps.billing.services import BillingSubjectService, InvoiceSyncService
from apps.billing.__tests__.factories import make_user


def _invoice_event(
    *,
    customer_id: str,
    subscription_id: str = '',
    invoice_id: str = 'in_x',
    status: str = 'paid',
    line_items: list | None = None,
) -> NormalizedEvent:
    line_items = line_items or [
        {'id': 'il_1', 'description': 'Premium (monthly)', 'amount': 1900, 'quantity': 1},
    ]
    return NormalizedEvent(
        provider='stripe',
        external_event_id='evt_inv',
        event_type='invoice.paid',
        kind='invoice_paid',
        subject_ref=None,
        payload={'data': {'object': {
            'id': invoice_id, 'object': 'invoice',
            'status': status,
            'number': 'INV-001',
            'currency': 'usd',
            'amount_due': 1900, 'amount_paid': 1900,
            'period_start': 1717718400, 'period_end': 1720310400,
            'hosted_invoice_url': 'https://stripe.test/inv',
            'invoice_pdf': 'https://stripe.test/inv.pdf',
            'customer': customer_id,
            'parent': {'type': 'subscription_details', 'subscription_details': {'subscription': subscription_id or None}},
            'lines': {'data': line_items},
        }}},
    )


class InvoiceSyncSubscriptionResolutionTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='inv@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        sub = self.subject.subscription
        sub.provider = 'stripe'
        sub.provider_customer_id = 'cus_inv'
        sub.provider_subscription_id = 'sub_inv'
        sub.save()

    def test_creates_invoice_keyed_off_subscription_id(self) -> None:
        event = _invoice_event(customer_id='cus_inv', subscription_id='sub_inv')
        invoice = InvoiceSyncService().sync_from_provider_event(event)

        self.assertIsNotNone(invoice)
        self.assertEqual(invoice.organization, self.subject.organization)
        self.assertEqual(invoice.subscription_id, self.subject.subscription.pk)
        self.assertEqual(invoice.amount_paid_cents, 1900)
        self.assertEqual(invoice.status, 'paid')
        self.assertEqual(invoice.line_items.count(), 1)
        self.assertEqual(invoice.line_items.first().description, 'Premium (monthly)')

    def test_falls_back_to_customer_id_when_no_subscription(self) -> None:
        event = _invoice_event(customer_id='cus_inv', subscription_id='')
        invoice = InvoiceSyncService().sync_from_provider_event(event)
        self.assertIsNotNone(invoice)
        self.assertEqual(invoice.organization, self.subject.organization)

    def test_no_local_subscription_skips_with_warning(self) -> None:
        event = _invoice_event(customer_id='cus_unknown')
        invoice = InvoiceSyncService().sync_from_provider_event(event)
        self.assertIsNone(invoice)
        self.assertFalse(Invoice.objects.exists())

    def test_replay_is_idempotent_and_updates_status(self) -> None:
        event = _invoice_event(customer_id='cus_inv', subscription_id='sub_inv')
        InvoiceSyncService().sync_from_provider_event(event)

        bumped = _invoice_event(
            customer_id='cus_inv', subscription_id='sub_inv', status='void',
        )
        InvoiceSyncService().sync_from_provider_event(bumped)

        self.assertEqual(Invoice.objects.count(), 1)
        invoice = Invoice.objects.get()
        self.assertEqual(invoice.status, 'void')

    def test_line_items_upsert_does_not_duplicate(self) -> None:
        event = _invoice_event(customer_id='cus_inv', subscription_id='sub_inv')
        InvoiceSyncService().sync_from_provider_event(event)
        InvoiceSyncService().sync_from_provider_event(event)

        self.assertEqual(InvoiceLineItem.objects.count(), 1)

    def test_unknown_status_falls_back_to_open(self) -> None:
        event = _invoice_event(
            customer_id='cus_inv', subscription_id='sub_inv', status='alien',
        )
        invoice = InvoiceSyncService().sync_from_provider_event(event)
        self.assertEqual(invoice.status, 'open')

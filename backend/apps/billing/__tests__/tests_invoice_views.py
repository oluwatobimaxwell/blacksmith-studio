"""HTTP-layer tests for invoice endpoints (user + academy scopes)."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.organizations.services import (
    OrganizationService,
    DefaultOrganizationService,
)

from apps.billing.models import Invoice, InvoiceLineItem
from apps.billing.services import BillingSubjectService, SubscriptionProvisioner
from apps.billing.__tests__.factories import make_user


def _invoice(*, user=None, organization=None, **overrides) -> Invoice:
    """Seed an Invoice against an org. When only `user=` is passed
    we resolve to that user's personal org so tests can keep using
    the older shorthand without knowing about the unification."""
    if organization is None and user is not None:
        organization = DefaultOrganizationService.ensure_for(user)
    defaults = {
        'number': 'INV-001', 'status': 'paid',
        'amount_due_cents': 1900, 'amount_paid_cents': 1900,
        'currency': 'usd', 'provider': 'stripe',
        'provider_invoice_id': overrides.get('provider_invoice_id', 'in_x'),
    }
    defaults.update(overrides)
    return Invoice.objects.create(
        organization=organization, **defaults,
    )


class UserInvoicesViewTests(APITestCase):
    def test_unauthenticated_returns_401(self) -> None:
        response = self.client.get('/api/billing/invoices/')
        self.assertEqual(response.status_code, 401)

    def test_user_sees_only_own_invoices(self) -> None:
        alice = make_user(email='alice@x.io')
        bob = make_user(email='bob@x.io')
        _invoice(user=alice, provider_invoice_id='in_alice')
        _invoice(user=bob, provider_invoice_id='in_bob')

        self.client.force_authenticate(alice)
        response = self.client.get('/api/billing/invoices/')
        self.assertEqual(response.status_code, 200)
        body = response.json()
        rows = body.get('results', body) if isinstance(body, dict) else body
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]['number'], 'INV-001')

    def test_status_filter_narrows_list(self) -> None:
        user = make_user(email='filtered@x.io')
        _invoice(user=user, provider_invoice_id='in_paid', status='paid')
        _invoice(user=user, provider_invoice_id='in_open', status='open')

        self.client.force_authenticate(user)
        response = self.client.get('/api/billing/invoices/?status=open')
        body = response.json()
        rows = body.get('results', body) if isinstance(body, dict) else body
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]['status'], 'open')


class UserInvoiceDetailViewTests(APITestCase):
    def test_detail_includes_line_items(self) -> None:
        user = make_user(email='detailer@x.io')
        invoice = _invoice(user=user)
        InvoiceLineItem.objects.create(
            invoice=invoice, description='Premium', amount_cents=1900,
            quantity=1, provider_line_item_id='il_1',
        )

        self.client.force_authenticate(user)
        response = self.client.get(f'/api/billing/invoices/{invoice.pk}/')
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(len(body['line_items']), 1)
        self.assertEqual(body['line_items'][0]['description'], 'Premium')

    def test_other_users_invoice_returns_404(self) -> None:
        alice = make_user(email='a@x.io')
        bob = make_user(email='b@x.io')
        invoice = _invoice(user=alice)

        self.client.force_authenticate(bob)
        response = self.client.get(f'/api/billing/invoices/{invoice.pk}/')
        self.assertEqual(response.status_code, 404)


class AcademyInvoicesAccessTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@academy.io')
        self.outsider = make_user(email='outsider@x.io')
        self.org = OrganizationService().create_academy(
            name='Academy', owner=self.owner, billing_email='b@academy.io',
        )
        SubscriptionProvisioner().ensure_subscription_shell(
            BillingSubjectService().for_organization(self.org),
        )
        _invoice(organization=self.org, provider_invoice_id='in_academy')

    def test_outsider_returns_403(self) -> None:
        self.client.force_authenticate(self.outsider)
        response = self.client.get(f'/api/billing/academy/{self.org.pk}/invoices/')
        self.assertEqual(response.status_code, 403)

    def test_owner_sees_academy_invoices(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.get(f'/api/billing/academy/{self.org.pk}/invoices/')
        self.assertEqual(response.status_code, 200)
        body = response.json()
        rows = body.get('results', body) if isinstance(body, dict) else body
        self.assertEqual(len(rows), 1)

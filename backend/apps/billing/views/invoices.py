"""Invoice read endpoints (user + academy scopes).

Read-only — the provider is the source of truth; we serve from the
local mirror so the FE doesn't need to round-trip Stripe to list.
Mutations flow through the Customer Portal or staff admin.

No payment-method endpoints by design — we don't mirror card data
locally. The Stripe Customer Portal owns that surface.
"""

from __future__ import annotations

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import IsAuthenticated

from apps.billing.enums import InvoiceStatus
from apps.billing.models import Invoice
from apps.billing.permissions import IsOrgManagerAnyRole
from apps.billing.serializers.invoice import InvoiceDetailSerializer, InvoiceSerializer
from apps.billing.services import BillingSubjectService

_INVOICE_STATUS_PARAM = OpenApiParameter(
    name='status', type=str,
    enum=[s.value for s in InvoiceStatus],
    description='Filter by invoice status.', required=False,
)


class _InvoiceListBase(ListAPIView):
    serializer_class = InvoiceSerializer

    def filter_status(self, qs):
        status_filter = self.request.query_params.get('status')
        if status_filter in {s.value for s in InvoiceStatus}:
            return qs.filter(status=status_filter)
        return qs


@extend_schema(parameters=[_INVOICE_STATUS_PARAM])
class UserInvoicesView(_InvoiceListBase):
    """Lists invoices billed against the caller's personal org."""
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Invoice.objects.none()
        personal_org = BillingSubjectService().subject_org_for_user(
            self.request.user,
        )
        return self.filter_status(
            Invoice.objects.filter(
                organization=personal_org,
            ).order_by('-created_at'),
        )


@extend_schema(parameters=[_INVOICE_STATUS_PARAM])
class AcademyInvoicesView(_InvoiceListBase):
    permission_classes = [IsAuthenticated, IsOrgManagerAnyRole]
    organization_url_kwarg = 'org_id'

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Invoice.objects.none()
        return self.filter_status(
            Invoice.objects.filter(
                organization_id=self.kwargs['org_id'],
            ).order_by('-created_at'),
        )


class UserInvoiceDetailView(RetrieveAPIView):
    """Detail for one invoice billed against the caller's personal org."""
    permission_classes = [IsAuthenticated]
    serializer_class = InvoiceDetailSerializer
    lookup_field = 'pk'

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Invoice.objects.none()
        personal_org = BillingSubjectService().subject_org_for_user(
            self.request.user,
        )
        return Invoice.objects.filter(
            organization=personal_org,
        ).prefetch_related('line_items')


class AcademyInvoiceDetailView(RetrieveAPIView):
    permission_classes = [IsAuthenticated, IsOrgManagerAnyRole]
    organization_url_kwarg = 'org_id'
    serializer_class = InvoiceDetailSerializer
    lookup_field = 'pk'

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Invoice.objects.none()
        return Invoice.objects.filter(
            organization_id=self.kwargs['org_id'],
        ).prefetch_related('line_items')

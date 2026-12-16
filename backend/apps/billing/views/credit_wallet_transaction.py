"""Credit wallet statement — read-only, paginated history of every
wallet mutation (AI charge, purchase, adjustment) with the balance
before and after each. Mirrors the credit-purchases views: the user
route reads the caller's personal wallet; the academy route reads an
org's wallet and requires an Owner/Billing manager role."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated

from apps.billing.models import CreditWalletTransaction
from apps.billing.permissions import IsOrgManagerAnyRole
from apps.billing.serializers.credit_wallet_transaction import (
    CreditWalletTransactionSerializer,
)


class UserCreditTransactionsView(ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = CreditWalletTransactionSerializer

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return CreditWalletTransaction.objects.none()
        from apps.billing.services import BillingSubjectService
        org = BillingSubjectService().subject_org_for_user(self.request.user)
        return CreditWalletTransaction.objects.filter(organization=org)

    @extend_schema(responses={200: CreditWalletTransactionSerializer(many=True)})
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)


class AcademyCreditTransactionsView(ListAPIView):
    permission_classes = [IsAuthenticated, IsOrgManagerAnyRole]
    organization_url_kwarg = 'org_id'
    serializer_class = CreditWalletTransactionSerializer

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return CreditWalletTransaction.objects.none()
        return CreditWalletTransaction.objects.filter(
            organization_id=self.kwargs['org_id'],
        )

    @extend_schema(responses={200: CreditWalletTransactionSerializer(many=True)})
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

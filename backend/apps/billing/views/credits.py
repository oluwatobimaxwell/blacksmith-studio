"""Credit + usage read endpoints — user-scoped and academy-scoped."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.billing.mode import is_usage_mode
from apps.billing.models import UsageCounter
from apps.billing.permissions import IsOrgManagerAnyRole, IsOrgOwnerOrBilling
from apps.billing.serializers import (
    CreditAlertSettingsSerializer,
    CreditsSummarySerializer,
    UsageCounterSerializer,
)
from apps.billing.services import BillingSubject, BillingSubjectService, CreditBalance


def _credits_summary(subject: BillingSubject) -> dict:
    balance = CreditBalance.of(subject)
    return {
        'included_month': balance.included_month,
        'included_remaining_month': balance.included_remaining_month,
        'purchased_balance': balance.purchased_balance,
        'available': balance.available,
        'low_balance_threshold': 0 if is_usage_mode() else subject.wallet.low_balance_threshold,
    }


def _set_low_balance_threshold(subject: BillingSubject, request) -> Response:
    serializer = CreditAlertSettingsSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    wallet = subject.wallet
    wallet.low_balance_threshold = serializer.validated_data['low_balance_threshold']
    # Re-arm so a freshly-raised threshold can alert on the current
    # balance instead of staying muted by a stale one-shot stamp.
    wallet.low_balance_alerted_at = None
    wallet.save(update_fields=[
        'low_balance_threshold', 'low_balance_alerted_at', 'updated_at',
    ])
    return Response(CreditsSummarySerializer(_credits_summary(subject)).data)


class UserCreditsView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        responses={200: CreditsSummarySerializer},
        operation_id='billing_user_credits_retrieve',
    )
    def get(self, request):
        subject = BillingSubjectService().for_user_subject(request.user)
        return Response(CreditsSummarySerializer(_credits_summary(subject)).data)


class AcademyCreditsView(APIView):
    permission_classes = [IsAuthenticated, IsOrgManagerAnyRole]
    organization_url_kwarg = 'org_id'

    @extend_schema(
        responses={200: CreditsSummarySerializer},
        operation_id='billing_academy_credits_retrieve',
    )
    def get(self, request, org_id):
        from apps.organizations.models import Organization
        org = get_object_or_404(Organization, pk=org_id)
        subject = BillingSubjectService().for_organization(org)
        return Response(CreditsSummarySerializer(_credits_summary(subject)).data)


class UserCreditAlertView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=CreditAlertSettingsSerializer,
        responses={200: CreditsSummarySerializer},
        operation_id='billing_user_credit_alert_update',
    )
    def patch(self, request):
        subject = BillingSubjectService().for_user_subject(request.user)
        return _set_low_balance_threshold(subject, request)


class AcademyCreditAlertView(APIView):
    permission_classes = [IsAuthenticated, IsOrgOwnerOrBilling]
    organization_url_kwarg = 'org_id'

    @extend_schema(
        request=CreditAlertSettingsSerializer,
        responses={200: CreditsSummarySerializer},
        operation_id='billing_academy_credit_alert_update',
    )
    def patch(self, request, org_id):
        from apps.organizations.models import Organization
        org = get_object_or_404(Organization, pk=org_id)
        subject = BillingSubjectService().for_organization(org)
        return _set_low_balance_threshold(subject, request)


class UserUsageView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        responses={200: UsageCounterSerializer(many=True)},
        operation_id='billing_user_usage_list',
    )
    def get(self, request):
        personal_org = BillingSubjectService().subject_org_for_user(request.user)
        counters = UsageCounter.objects.filter(
            organization=personal_org,
        ).order_by('metric', 'period_start')
        return Response(UsageCounterSerializer(counters, many=True).data)


class AcademyUsageView(APIView):
    permission_classes = [IsAuthenticated, IsOrgManagerAnyRole]
    organization_url_kwarg = 'org_id'

    @extend_schema(
        responses={200: UsageCounterSerializer(many=True)},
        operation_id='billing_academy_usage_list',
    )
    def get(self, request, org_id):
        counters = UsageCounter.objects.filter(
            organization_id=org_id,
        ).order_by('metric', 'period_start')
        return Response(UsageCounterSerializer(counters, many=True).data)

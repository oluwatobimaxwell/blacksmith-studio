"""Subscription read endpoints — user-scoped and academy-scoped."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.billing.models import Subscription
from apps.billing.permissions import IsOrgManagerAnyRole
from apps.billing.serializers import SubscriptionSerializer
from apps.billing.services import BillingSubjectService


class UserSubscriptionView(APIView):
    """The caller's personal-org subscription."""
    permission_classes = [IsAuthenticated]

    @extend_schema(
        responses={200: SubscriptionSerializer},
        operation_id='billing_user_subscription_retrieve',
    )
    def get(self, request):
        personal_org = BillingSubjectService().subject_org_for_user(request.user)
        sub = get_object_or_404(Subscription.objects.select_related(*SubscriptionSerializer.RELATED), organization=personal_org)
        return Response(SubscriptionSerializer(sub).data)


class AcademySubscriptionView(APIView):
    permission_classes = [IsAuthenticated, IsOrgManagerAnyRole]
    organization_url_kwarg = 'org_id'

    @extend_schema(
        responses={200: SubscriptionSerializer},
        operation_id='billing_academy_subscription_retrieve',
    )
    def get(self, request, org_id):
        sub = get_object_or_404(Subscription.objects.select_related(*SubscriptionSerializer.RELATED), organization_id=org_id)
        return Response(SubscriptionSerializer(sub).data)

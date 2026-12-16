"""Plan-change endpoints — proration preview and apply.

Two-step UX: the FE first POSTs to `proration-preview/` to render the
"Charged today $X, then $Y" modal, then POSTs to `plan-change/` to swap
the plan. A dearer plan answers `applied: false` with a payment page
when the card needs a check or is declined. Both gate on the same
Owner/Billing role check as Checkout.

Local `Subscription` rows do NOT update here — the provider emits
`customer.subscription.updated` after the modify lands and
`SubscriptionSyncService` writes the new state.
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.workspace import Workspace

from apps.billing.exceptions import ExtraSeatsRefused
from apps.billing.permissions import SellsSomething
from apps.billing.serializers import (
    PlanChangeRequestSerializer,
    ProrationPreviewRequestSerializer,
    ProrationPreviewResponseSerializer,
    SubscriptionChangeSerializer,
)
from apps.billing.services import PlanChangeService
from apps.billing.views.checkout import _resolve_subject_with_role_check


class ProrationPreviewView(APIView):
    permission_classes = [SellsSomething, IsAuthenticated]

    @extend_schema(
        request=ProrationPreviewRequestSerializer,
        responses={200: ProrationPreviewResponseSerializer},
    )
    def post(self, request):
        body = ProrationPreviewRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        data = body.validated_data

        subject = _resolve_subject_with_role_check(
            request,
            subject_kind=data['subject_kind'],
            subject_id=data.get('subject_id'),
        )
        try:
            preview = PlanChangeService().preview(
                subject=subject,
                plan_slug=data['plan_slug'],
                interval=data['interval'],
                extra_seats=data['extra_seats'],
            )
        except ExtraSeatsRefused as exc:
            return Response({'detail': str(exc)}, status=400)
        return Response(ProrationPreviewResponseSerializer(preview).data)


class PlanChangeView(APIView):
    permission_classes = [SellsSomething, IsAuthenticated]

    @extend_schema(
        request=PlanChangeRequestSerializer,
        responses={200: SubscriptionChangeSerializer},
    )
    def post(self, request):
        body = PlanChangeRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        data = body.validated_data

        subject = _resolve_subject_with_role_check(
            request,
            subject_kind=data['subject_kind'],
            subject_id=data.get('subject_id'),
        )
        try:
            change = PlanChangeService().change(
                subject=subject,
                plan_slug=data['plan_slug'],
                interval=data['interval'],
                extra_seats=data['extra_seats'],
                success_url=Workspace(subject.organization).absolute(data['success_path']),
                cancel_url=Workspace(subject.organization).absolute(data['cancel_path']),
            )
        except ExtraSeatsRefused as exc:
            return Response({'detail': str(exc)}, status=400)
        return Response(SubscriptionChangeSerializer(change).data)

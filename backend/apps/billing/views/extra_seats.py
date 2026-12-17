"""Seats beyond the plan's: set the subscription's extra learners or
developers, or pay for extra trials this month. Owner and billing roles,
the same check as checkout."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.workspace import Workspace

from apps.billing.exceptions import ExtraSeatsRefused
from apps.billing.permissions import SellsSomething
from apps.billing.serializers import SubscriptionChangeSerializer
from apps.billing.serializers.extra_seats import (
    ExtraTrialsCheckoutRequestSerializer,
    ExtraTrialsCheckoutResponseSerializer,
)
from apps.billing.serializers.extra_seats_change import ExtraSeatsChangeRequestSerializer
from apps.billing.services import ExtraSeats, ExtraTrials
from apps.billing.views.checkout import _resolve_subject_with_role_check


class ExtraSeatsView(APIView):
    permission_classes = [SellsSomething, IsAuthenticated]

    @extend_schema(request=ExtraSeatsChangeRequestSerializer, responses={200: SubscriptionChangeSerializer})
    def post(self, request):
        body = ExtraSeatsChangeRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        data = body.validated_data
        subject = _resolve_subject_with_role_check(
            request, subject_kind=data['subject_kind'], subject_id=data['subject_id'],
        )
        try:
            change = ExtraSeats().set(subject.organization, data['quantity'], data['pay_when'])
        except ExtraSeatsRefused as exc:
            return Response({'detail': exc.said}, status=400)
        return Response(SubscriptionChangeSerializer(change).data)


class ExtraTrialsCheckoutView(APIView):
    permission_classes = [SellsSomething, IsAuthenticated]

    @extend_schema(request=ExtraTrialsCheckoutRequestSerializer, responses={200: ExtraTrialsCheckoutResponseSerializer})
    def post(self, request):
        body = ExtraTrialsCheckoutRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        data = body.validated_data
        subject = _resolve_subject_with_role_check(
            request, subject_kind=data['subject_kind'], subject_id=data['subject_id'],
        )
        try:
            url = ExtraTrials().checkout(
                subject.organization, data['quantity'],
                success_url=Workspace(subject.organization).absolute(data['success_path']), cancel_url=Workspace(subject.organization).absolute(data['cancel_path']),
            )
        except ExtraSeatsRefused as exc:
            return Response({'detail': exc.said}, status=400)
        return Response({'url': url})

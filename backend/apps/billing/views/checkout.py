"""Checkout endpoints — kick off a vendor-hosted subscription flow and
cancel an existing subscription.

Body shape decides whose subscription is touched:
  - `subject_kind='user'`         → caller's own subscription.
  - `subject_kind='organization'` → academy's subscription; requires
    the `can_manage_billing` capability on the org.

Heavy lifting is done by `CheckoutService` (a facade over the active
`PaymentProvider`).
"""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.workspace import Workspace

from apps.billing.exceptions import ExtraSeatsRefused
from apps.billing.permissions import SellsSomething
from apps.billing.serializers.checkout import (
    CancelSubscriptionRequestSerializer,
    CheckoutSessionRequestSerializer,
    CheckoutSessionResponseSerializer,
)
from apps.billing.services import (
    BillingSubject,
    BillingSubjectService,
    CheckoutService,
    ProviderUnavailable,
)


def _resolve_subject_with_role_check(
    request,
    *,
    subject_kind: str,
    subject_id,
) -> BillingSubject:
    if subject_kind == 'user':
        return BillingSubjectService().for_user_subject(request.user)

    from apps.organizations.models import Organization
    from utils.capabilities import Capabilities

    org = get_object_or_404(Organization, pk=subject_id)
    # `can_manage_billing`, not a second role list: the roster that
    # governs the billing surface governs committing money on it too.
    if not Capabilities.for_user(request.user).allows(
        'can_manage_billing', organization=org,
    ):
        raise PermissionDenied(
            'Only owners, admins, and billing managers can manage billing.',
        )
    return BillingSubjectService().for_organization(org)


class CheckoutSessionView(APIView):
    permission_classes = [SellsSomething, IsAuthenticated]

    @extend_schema(
        request=CheckoutSessionRequestSerializer,
        responses={200: CheckoutSessionResponseSerializer},
    )
    def post(self, request):
        body = CheckoutSessionRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        data = body.validated_data

        subject = _resolve_subject_with_role_check(
            request,
            subject_kind=data['subject_kind'],
            subject_id=data.get('subject_id'),
        )
        try:
            url = CheckoutService().create_subscription_session(
                subject=subject,
                plan_slug=data['plan_slug'],
                interval=data['interval'],
                success_url=Workspace(subject.organization).absolute(data['success_path']),
                cancel_url=Workspace(subject.organization).absolute(data['cancel_path']),
                extra_seats=data['extra_seats'],
                provider_slug=data.get('provider') or None,
            )
        except (ExtraSeatsRefused, ProviderUnavailable) as exc:
            return Response({'detail': exc.said}, status=400)
        return Response({'url': url})


class CancelSubscriptionView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=CancelSubscriptionRequestSerializer,
        responses={200: None},
    )
    def post(self, request):
        body = CancelSubscriptionRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        data = body.validated_data

        subject = _resolve_subject_with_role_check(
            request,
            subject_kind=data['subject_kind'],
            subject_id=data.get('subject_id'),
        )
        CheckoutService().cancel_subscription(
            subject=subject, at_period_end=data['at_period_end'],
        )
        return Response(status=200)

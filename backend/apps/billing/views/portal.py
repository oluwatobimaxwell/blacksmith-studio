"""Customer portal + academy billing email endpoints.

Portal session is the FE's pathway to Stripe-hosted UI for cards,
invoice history, cancellation, and customer-side email edits.

Academy billing email is editable independently because the academy
plan's billing recipient often isn't the same person as the academy
owner's auth account (a school's finance office, for instance).
"""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.workspace import Workspace

from apps.billing.permissions import SellsSomething
from apps.billing.serializers.portal import (
    AcademyBillingEmailUpdateSerializer,
    PortalSessionRequestSerializer,
    PortalSessionResponseSerializer,
)
from apps.billing.services import AcademyBillingEmailService, CustomerPortalService
from apps.billing.views.checkout import _resolve_subject_with_role_check


class PortalSessionView(APIView):
    permission_classes = [SellsSomething, IsAuthenticated]

    @extend_schema(
        request=PortalSessionRequestSerializer,
        responses={200: PortalSessionResponseSerializer},
    )
    def post(self, request):
        body = PortalSessionRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        data = body.validated_data

        subject = _resolve_subject_with_role_check(
            request,
            subject_kind=data['subject_kind'],
            subject_id=data.get('subject_id'),
        )
        url = CustomerPortalService().create_session(
            subject, return_url=Workspace(subject.organization).absolute(data['return_path']),
        )
        return Response({'url': url})


class AcademyBillingEmailView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=AcademyBillingEmailUpdateSerializer,
        responses={200: AcademyBillingEmailUpdateSerializer},
    )
    def patch(self, request, org_id):
        # Reuses the Owner/Billing role check from the checkout view —
        # touching the academy's billing email is a money-touching
        # action and gates the same way.
        _resolve_subject_with_role_check(
            request, subject_kind='organization', subject_id=org_id,
        )
        from apps.organizations.models import Organization
        org = get_object_or_404(Organization, pk=org_id)

        body = AcademyBillingEmailUpdateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        AcademyBillingEmailService().update(org, email=body.validated_data['email'])
        return Response({'email': org.billing_email})

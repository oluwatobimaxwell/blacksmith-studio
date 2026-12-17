"""Credit-purchase endpoints — freeform Checkout + read-only history.

Mirrors the subscription Checkout view: subject_kind=user is the
caller's own wallet; subject_kind=organization requires Owner or
Billing role on the academy.
"""

from __future__ import annotations

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.workspace import Workspace

from apps.billing.models import CreditPurchase
from apps.billing.permissions import IsOrgManagerAnyRole, SellsSomething
from apps.billing.providers import available_providers
from apps.billing.serializers.credit_purchase import (
    CreditCheckoutSessionRequestSerializer,
    CreditCheckoutSessionResponseSerializer,
    CreditConfigSerializer,
    CreditProviderSerializer,
    CreditPurchaseSerializer,
)
from apps.billing.services import (
    CheckoutService,
    CreditAmountOutOfRange,
    ProviderUnavailable,
    TopupQuoteService,
)
from apps.billing.views.checkout import _resolve_subject_with_role_check


class CreditCheckoutSessionView(APIView):
    permission_classes = [SellsSomething, IsAuthenticated]

    @extend_schema(
        request=CreditCheckoutSessionRequestSerializer,
        responses={200: CreditCheckoutSessionResponseSerializer},
    )
    def post(self, request):
        body = CreditCheckoutSessionRequestSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        data = body.validated_data

        subject = _resolve_subject_with_role_check(
            request,
            subject_kind=data['subject_kind'],
            subject_id=data.get('subject_id'),
        )
        try:
            url = CheckoutService().create_credit_session(
                subject=subject,
                credits=data['credits'],
                success_url=Workspace(subject.organization).absolute(data['success_path']),
                cancel_url=Workspace(subject.organization).absolute(data['cancel_path']),
                provider_slug=data.get('provider') or None,
            )
        except CreditAmountOutOfRange as exc:
            # Serializer also bounds-checks, but the service guards
            # again so non-HTTP callers stay safe.
            return Response({'credits': exc.said}, status=400)
        except ProviderUnavailable as exc:
            # Only reachable when nobody chose and the *default* is
            # the unconfigured one — a chosen slug was checked against
            # the offered list before it got here.
            return Response({'provider': exc.said}, status=400)

        return Response({
            'url': url,
            'amount_cents': TopupQuoteService().usd_cents(subject, data['credits']),
        })


class CreditConfigView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        parameters=[OpenApiParameter(
            'organization', str, required=False,
            description="The workspace buying: its plan's top-up discount is applied to the price.",
        )],
        responses={200: CreditConfigSerializer},
    )
    def get(self, request):
        offered = available_providers()
        organization = request.query_params.get('organization')
        quotes = TopupQuoteService()
        subject = (
            _resolve_subject_with_role_check(request, subject_kind='organization', subject_id=organization)
            if organization else None
        )
        # Serialized rather than hand-built: the provider shape is
        # declared once, so a field added to `CreditProviderSerializer`
        # reaches the client instead of only reaching its type.
        return Response({
            'price_per_credit_micros': quotes.credit_price_usd_micros(subject),
            'standard_price_per_credit_micros': quotes.credit_price_usd_micros(None),
            'discount_percent': quotes.discount_percent(subject),
            'discount_plan_name': quotes.discount_plan_name(subject),
            # The lowest floor on offer, taken from the same list the
            # response carries — asking the registry a second time is
            # a second answer to one question, and the two can differ
            # once "on offer" depends on anything but settings.
            'min_credits': min((p.min_credits for p in offered), default=0),
            'providers': CreditProviderSerializer(offered, many=True).data,
        })


class UserCreditPurchasesView(ListAPIView):
    """Paginated, like the statement beside it: a wallet that has been
    topped up for a year has more receipts than one page, and the
    count is what the wallet surface reports without reading them."""

    permission_classes = [IsAuthenticated]
    serializer_class = CreditPurchaseSerializer

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return CreditPurchase.objects.none()
        from apps.billing.services import BillingSubjectService
        personal_org = BillingSubjectService().subject_org_for_user(
            self.request.user,
        )
        return CreditPurchase.objects.filter(
            organization=personal_org,
        ).select_related('organization')

    @extend_schema(responses={200: CreditPurchaseSerializer(many=True)})
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)


class AcademyCreditPurchasesView(ListAPIView):
    permission_classes = [IsAuthenticated, IsOrgManagerAnyRole]
    organization_url_kwarg = 'org_id'
    serializer_class = CreditPurchaseSerializer

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return CreditPurchase.objects.none()
        return CreditPurchase.objects.filter(
            organization_id=self.kwargs['org_id'],
        ).select_related('organization')

    @extend_schema(responses={200: CreditPurchaseSerializer(many=True)})
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

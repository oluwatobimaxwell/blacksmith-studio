"""`GET /api/billing/pricing/` — public pricing page payload.

The listed plans with their line of copy, the compare table built
from them, and who can take a plan. USD is canonical; NGN ships
alongside for displays that localize to naira, and for Paystack, which
charges it.
"""

from __future__ import annotations

from typing import Any

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.billing.plans import PlanCatalog, compare_sections, pricing_card
from apps.billing.providers import subscription_providers
from apps.billing.serializers import PricingResponseSerializer


class PublicPricingView(APIView):
    """Single endpoint that powers the marketing pricing page.

    Public on purpose — this is the price list anyone visiting the
    website sees, and it has no per-user data. Cache-friendly: the
    response only changes when staff edit a plan, or the marketing
    copy ships in a new deploy.
    """

    permission_classes = [AllowAny]
    authentication_classes: list = []

    @extend_schema(
        operation_id='billing_pricing_public',
        responses={200: PricingResponseSerializer},
    )
    def get(self, request: Request) -> Response:
        plans_payload: list[dict[str, Any]] = [
            pricing_card(plan)
            for plan in PlanCatalog.all().values()
            if plan.is_listed
        ]
        payload = {
            'plans': plans_payload,
            'compare_sections': [
                {
                    'key': section.key,
                    'title': section.title,
                    'rows': [
                        {'label': row.label, 'values': dict(row.values)}
                        for row in section.rows
                    ],
                }
                for section in compare_sections()
            ],
            'providers': subscription_providers(),
        }
        serializer = PricingResponseSerializer(payload)
        return Response(serializer.data)

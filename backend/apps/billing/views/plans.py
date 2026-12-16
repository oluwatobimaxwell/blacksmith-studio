"""`GET /api/billing/plans/` — public-ish plan catalog."""

from __future__ import annotations

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.organizations.enums import OrganizationKind

from apps.billing.plans import PlanCatalog
from apps.billing.plans.plan_payload import plan_payload
from apps.billing.serializers import PlanDefinitionSerializer


class PlanCatalogView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        parameters=[OpenApiParameter(
            'kind', str, enum=list(OrganizationKind.values), required=False,
            description='Only plans for this kind of workspace.',
        )],
        responses={200: PlanDefinitionSerializer(many=True)},
        operation_id='billing_plans_list',
    )
    def get(self, request):
        kind = request.query_params.get('kind')
        plans = [
            plan_payload(p) for p in PlanCatalog.all().values()
            if p.is_listed and (not kind or p.workspace_kind == kind)
        ]
        serializer = PlanDefinitionSerializer(plans, many=True)
        return Response(serializer.data)

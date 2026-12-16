"""Credit-budget CRUD — academy-scoped, owner/billing only.

Per-member / per-project / org-wide credit caps. Enforcement lives in
`CreditBudgetService` (called from the AI-credit meter); these views
just manage the rows.
"""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.billing.models import CreditBudget
from apps.billing.permissions import IsOrgOwnerOrBilling
from apps.billing.serializers import CreditBudgetSerializer


def _org(org_id):
    from apps.organizations.models import Organization
    return get_object_or_404(Organization, pk=org_id)


class AcademyCreditBudgetsView(APIView):
    permission_classes = [IsAuthenticated, IsOrgOwnerOrBilling]
    organization_url_kwarg = 'org_id'

    @extend_schema(
        responses={200: CreditBudgetSerializer(many=True)},
        operation_id='billing_academy_budgets_list',
    )
    def get(self, request, org_id):
        org = _org(org_id)
        budgets = (
            CreditBudget.objects
            .filter(organization=org)
            .select_related('member_user', 'project')
        )
        return Response(
            CreditBudgetSerializer(
                budgets, many=True, context={'organization': org},
            ).data,
        )

    @extend_schema(
        request=CreditBudgetSerializer,
        responses={201: CreditBudgetSerializer},
        operation_id='billing_academy_budgets_create',
    )
    def post(self, request, org_id):
        org = _org(org_id)
        serializer = CreditBudgetSerializer(
            data=request.data, context={'organization': org},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save(organization=org, created_by=request.user)
        return Response(serializer.data, status=201)


class AcademyCreditBudgetDetailView(APIView):
    permission_classes = [IsAuthenticated, IsOrgOwnerOrBilling]
    organization_url_kwarg = 'org_id'

    @staticmethod
    def _budget(org_id, budget_id) -> CreditBudget:
        return get_object_or_404(
            CreditBudget, pk=budget_id, organization_id=org_id,
        )

    @extend_schema(
        request=CreditBudgetSerializer,
        responses={200: CreditBudgetSerializer},
        operation_id='billing_academy_budgets_update',
    )
    def patch(self, request, org_id, budget_id):
        budget = self._budget(org_id, budget_id)
        serializer = CreditBudgetSerializer(
            budget, data=request.data, partial=True,
            context={'organization': budget.organization},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    @extend_schema(
        responses={204: None},
        operation_id='billing_academy_budgets_delete',
    )
    def delete(self, request, org_id, budget_id):
        self._budget(org_id, budget_id).delete()
        return Response(status=204)

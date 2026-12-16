"""What is left on a self-hosted instance's own AI accounts, for those who look after a workspace's billing. Found only
on a usage deployment: elsewhere the workspace buys credits from us."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.billing.mode import is_usage_mode
from apps.billing.permissions import IsOrgOwnerOrBilling
from apps.billing.serializers import AiAccountSerializer
from apps.billing.services import AiAccounts


class AcademyAiBalanceView(APIView):
    permission_classes = [IsAuthenticated, IsOrgOwnerOrBilling]
    organization_url_kwarg = 'org_id'

    @extend_schema(responses={200: AiAccountSerializer(many=True)}, operation_id='billing_academy_ai_balance_retrieve')
    def get(self, request, org_id):
        if not is_usage_mode():
            raise NotFound()
        return Response(AiAccountSerializer(AiAccounts.in_use(), many=True).data)

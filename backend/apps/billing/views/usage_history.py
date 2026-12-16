"""Usage-history endpoint — the billing "Usage" page's read model.

Org-scoped: returns the histogram series, by-kind breakdown, totals,
and a paginated slice of the newest `LLMUsage` rows for one org over a
date range. Gated by `IsOrgManagerAnyRole` (same as the other academy
billing reads).
"""

from __future__ import annotations

from datetime import timedelta

from django.utils.timezone import localdate
from drf_spectacular.utils import OpenApiParameter, OpenApiTypes, extend_schema
from rest_framework import serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ai.models import LLMUsageKind

from apps.billing.permissions import IsOrgManagerAnyRole
from apps.billing.serializers.llm_usage import UsageHistorySerializer
from apps.billing.services.usage.usage_history_query import DEFAULT_EVENTS_LIMIT, MAX_EVENTS_LIMIT, UsageHistoryQuery
from apps.billing.services.usage.usage_history_service import UsageHistoryService

# Default window when the caller passes no dates: the trailing 30 days.
_DEFAULT_WINDOW_DAYS = 30
# Hard ceiling so a custom range can't ask for thousands of buckets.
_MAX_SPAN_DAYS = 366


class _QueryParamsSerializer(serializers.Serializer):
    date_from = serializers.DateField(required=False)
    date_to = serializers.DateField(required=False)
    kind = serializers.ChoiceField(
        choices=LLMUsageKind.values, required=False, allow_blank=True,
    )
    limit = serializers.IntegerField(
        required=False, min_value=1, max_value=MAX_EVENTS_LIMIT,
        default=DEFAULT_EVENTS_LIMIT,
    )
    offset = serializers.IntegerField(required=False, min_value=0, default=0)

    def validate(self, attrs: dict) -> dict:
        today = localdate()
        date_to = attrs.get('date_to') or today
        date_from = attrs.get('date_from') or (
            date_to - timedelta(days=_DEFAULT_WINDOW_DAYS - 1)
        )
        if date_from > date_to:
            raise serializers.ValidationError(
                'date_from must be on or before date_to.',
            )
        if (date_to - date_from).days > _MAX_SPAN_DAYS:
            raise serializers.ValidationError(
                f'Date range cannot exceed {_MAX_SPAN_DAYS} days.',
            )
        attrs['date_from'] = date_from
        attrs['date_to'] = date_to
        return attrs


class AcademyUsageHistoryView(APIView):
    permission_classes = [IsAuthenticated, IsOrgManagerAnyRole]
    organization_url_kwarg = 'org_id'

    @extend_schema(
        parameters=[
            OpenApiParameter('date_from', OpenApiTypes.DATE),
            OpenApiParameter('date_to', OpenApiTypes.DATE),
            OpenApiParameter(
                'kind', OpenApiTypes.STR, enum=LLMUsageKind.values,
            ),
            OpenApiParameter('limit', OpenApiTypes.INT),
            OpenApiParameter('offset', OpenApiTypes.INT),
        ],
        responses={200: UsageHistorySerializer},
        operation_id='billing_academy_usage_history_retrieve',
    )
    def get(self, request, org_id):
        params = _QueryParamsSerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        data = params.validated_data
        query = UsageHistoryQuery(
            organization_id=str(org_id),
            date_from=data['date_from'],
            date_to=data['date_to'],
            kind=data.get('kind') or None,
            limit=data['limit'],
            offset=data['offset'],
        )
        result = UsageHistoryService().build(query)
        return Response(UsageHistorySerializer(result).data)

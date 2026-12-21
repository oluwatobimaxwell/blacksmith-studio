"""`/api/organizations/<org_id>/apps/builds/<app_id>/publish/`: what Publish would publish, and pressing it, for an app
built in Studio."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response

from apps.studio_apps.publishing import AppPublishing
from apps.studio_apps.serializers import AppPublishPlanSerializer, AppPublishRequestSerializer, AppPublishSerializer
from apps.studio_apps.views.app_source_view import AppSourceView

__all__ = ['AppPublishView']


class AppPublishView(AppSourceView):
    @extend_schema(responses={200: AppPublishPlanSerializer})
    def get(self, request, org_id, app_id):
        return Response(AppPublishPlanSerializer(AppPublishing().plan(user=request.user, app=self.app)).data)

    @extend_schema(request=AppPublishRequestSerializer, responses={202: AppPublishSerializer})
    def post(self, request, org_id, app_id):
        given = AppPublishRequestSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        publish = AppPublishing().start(user=request.user, app=self.app, version=given.validated_data['version'])
        return Response(AppPublishSerializer(publish).data, status=status.HTTP_202_ACCEPTED)

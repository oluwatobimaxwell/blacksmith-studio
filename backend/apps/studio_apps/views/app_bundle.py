"""`POST /api/organizations/<org_id>/apps/bundles/`: take an uploaded bundle into the workspace."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.organizations.models import Organization
from apps.organizations.permissions import CanManageAppsPermission

from apps.studio_apps.models import AppInstallation
from apps.studio_apps.serializers import AppBundleInputSerializer, AppInstallationSerializer
from apps.studio_apps.services import BundlePublisher
from apps.studio_apps.views.app_refusal_view import AppRefusalView

__all__ = ['AppBundleView']


class AppBundleView(AppRefusalView):
    permission_classes = [IsAuthenticated, CanManageAppsPermission]

    @extend_schema(request=AppBundleInputSerializer, responses={201: AppInstallationSerializer})
    def post(self, request, org_id):
        given = AppBundleInputSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        installation = BundlePublisher().publish(
            user=request.user,
            organization=get_object_or_404(Organization, pk=org_id),
            upload_id=str(given.validated_data['upload']),
        )
        shown = AppInstallation.objects.for_display().get(pk=installation.pk)
        return Response(AppInstallationSerializer(shown).data, status=201)

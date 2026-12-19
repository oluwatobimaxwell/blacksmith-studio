"""`POST /api/organizations/<org_id>/apps/bundles/review/`: what adding an uploaded bundle would do, before it is added."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.organizations.models import Organization
from apps.organizations.permissions import CanManageAppsPermission

from apps.studio_apps.serializers import AppBundleReviewSerializer, AppBundleUploadSerializer
from apps.studio_apps.services import BundleReviewer
from apps.studio_apps.views.app_refusal_view import AppRefusalView

__all__ = ['AppBundleReviewView']


class AppBundleReviewView(AppRefusalView):
    permission_classes = [IsAuthenticated, CanManageAppsPermission]

    @extend_schema(request=AppBundleUploadSerializer, responses={200: AppBundleReviewSerializer})
    def post(self, request, org_id):
        given = AppBundleUploadSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        review = BundleReviewer().review(
            user=request.user,
            organization=get_object_or_404(Organization, pk=org_id),
            upload_id=str(given.validated_data['upload']),
        )
        return Response(AppBundleReviewSerializer(review).data)

"""`POST /api/organizations/<org_id>/apps/bundles/review/`: what adding an uploaded bundle would do, before it is added."""

from __future__ import annotations

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response

from apps.organizations.models import Organization
from apps.studio_apps.serializers import AppBundleReviewSerializer, AppBundleUploadSerializer
from apps.studio_apps.services import BundleReviewer
from apps.studio_apps.views.developer_key_view import DeveloperKeyView

__all__ = ['AppBundleReviewView']


class AppBundleReviewView(DeveloperKeyView):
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

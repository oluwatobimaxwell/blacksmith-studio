"""`POST /api/organizations/<org_id>/apps/bundles/upload/`: a grant to put a bundle straight into the bucket, for the
apps CLI; its upload is then reviewed and added as any other."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema

from apps.studio_apps.serializers import AppBundleGrantSerializer
from apps.studio_apps.views.developer_key_view import DeveloperKeyView
from apps.uploads.enums import UploadPurpose
from apps.uploads.serializers import UploadGrantSerializer
from apps.uploads.views.grant import UploadGrantView

__all__ = ['AppBundleGrantView']


class AppBundleGrantView(DeveloperKeyView):
    """The uploads grant, with the bundle's purpose, workspace and type fixed by the URL rather than asked."""

    @extend_schema(request=AppBundleGrantSerializer, responses={201: UploadGrantSerializer})
    def post(self, request, org_id):
        given = AppBundleGrantSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        return UploadGrantView.granted(
            request,
            purpose=UploadPurpose.APP_BUNDLE,
            owner_id=str(org_id),
            content_type='application/zip',
            **given.validated_data,
        )

"""`POST /api/uploads/` — a grant to put one file straight into the bucket."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.uploads.exceptions import UploadRefused
from apps.uploads.serializers import GrantUploadInputSerializer, UploadGrantSerializer
from apps.uploads.services import UploadGrants

__all__ = ['UploadGrantView']


class UploadGrantView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(request=GrantUploadInputSerializer, responses={201: UploadGrantSerializer})
    def post(self, request: Request) -> Response:
        data = GrantUploadInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        return self.granted(request, **data.validated_data)

    @staticmethod
    def granted(request: Request, **asked) -> Response:
        """The grant for what was asked, or the refusal as a 400 with its sentence."""
        try:
            granted = UploadGrants().grant(user=request.user, **asked)
        except UploadRefused as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(UploadGrantSerializer(granted).data, status=201)

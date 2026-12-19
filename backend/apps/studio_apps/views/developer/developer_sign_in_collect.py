"""`POST /api/apps/developer/sign-ins/collect/`: the apps CLI polling its sign-in, and taking its key once approved."""

from __future__ import annotations

from typing import ClassVar

from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import NotFound
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.studio_apps.serializers.developer import (
    DeveloperSignInCollectedSerializer,
    DeveloperSignInCollectSerializer,
)
from apps.studio_apps.services.developer_sign_ins import DeveloperSignIns

__all__ = ['DeveloperSignInCollectView']


class DeveloperSignInCollectView(APIView):
    authentication_classes: ClassVar[list] = []
    permission_classes = [AllowAny]

    @extend_schema(request=DeveloperSignInCollectSerializer, responses={200: DeveloperSignInCollectedSerializer})
    def post(self, request):
        given = DeveloperSignInCollectSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        collected = DeveloperSignIns().collect(given.validated_data['device_code'])
        if collected is None:
            raise NotFound('No such sign-in: run the sign-in again.')
        return Response(DeveloperSignInCollectedSerializer(collected).data)

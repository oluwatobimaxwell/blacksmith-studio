"""`POST /api/apps/developer/sign-ins/`: the apps CLI beginning its sign-in, before anyone is signed in."""

from __future__ import annotations

from typing import ClassVar

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from apps.studio_apps.serializers.developer import DeveloperSignInBeginSerializer, DeveloperSignInBegunSerializer
from apps.studio_apps.services.developer_sign_ins import DeveloperSignIns

__all__ = ['DeveloperSignInBeginView']


class DeveloperSignInBeginView(APIView):
    authentication_classes: ClassVar[list] = []
    permission_classes = [AllowAny]
    throttle_classes = [AnonRateThrottle]

    @extend_schema(request=DeveloperSignInBeginSerializer, responses={201: DeveloperSignInBegunSerializer})
    def post(self, request):
        given = DeveloperSignInBeginSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        begun = DeveloperSignIns().begin(given.validated_data['name'])
        return Response(DeveloperSignInBegunSerializer(begun).data, status=201)

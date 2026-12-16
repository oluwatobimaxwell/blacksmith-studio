"""What a machine's agent asks of us before it is connected: the install script, and joining."""

from __future__ import annotations

from django.http import HttpResponse
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.machines.services import InstallCommand, MachineJoin

__all__ = ['InstallScriptView', 'MachineJoinView']


class InstallScriptView(APIView):
    """`GET /api/machines/install.sh`: the script the install command pipes to `sh`."""

    permission_classes = [AllowAny]
    authentication_classes: list = []

    @extend_schema(exclude=True)
    def get(self, request: Request) -> HttpResponse:
        return HttpResponse(InstallCommand.script(), content_type='text/x-shellscript; charset=utf-8')


class MachineJoinView(APIView):
    """`POST /api/machines/join/`: the agent's join token, once, for a secret of its own."""

    permission_classes = [AllowAny]
    authentication_classes: list = []

    @extend_schema(exclude=True)
    def post(self, request: Request) -> Response:
        joined = MachineJoin().join(str(request.data.get('token') or ''), request.data.get('facts'))
        if joined is None:
            return Response(
                {'detail': 'This link was used already or has run out. Make a new one in the workspace settings.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        machine, secret = joined
        return Response({'machine': str(machine.pk), 'name': machine.name, 'secret': secret})

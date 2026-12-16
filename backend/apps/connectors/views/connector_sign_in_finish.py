"""`POST /api/connectors/sign-in/finish/`: the team app handing back what the service gave it when a sign-in is done."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.connectors.serializers import ConnectorSignedInSerializer, ConnectorSignInFinishSerializer
from apps.connectors.services import ConnectorSignIn

__all__ = ['ConnectorSignInFinishView']


class ConnectorSignInFinishView(APIView):
    """Only the member who started the sign-in may finish it."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=ConnectorSignInFinishSerializer, responses={200: ConnectorSignedInSerializer})
    def post(self, request):
        given = ConnectorSignInFinishSerializer(data=request.data)
        given.is_valid(raise_exception=True)
        connector, return_to = ConnectorSignIn().finish(request.user, **given.validated_data)
        return Response({'name': connector.name, 'return_to': return_to})

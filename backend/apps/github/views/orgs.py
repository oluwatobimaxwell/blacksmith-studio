import logging

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from clients.github import GithubAuthError, GithubForbiddenError

from apps.github.models import GithubConnection
from apps.github.serializers import GithubOrgSerializer
from apps.github.services import (
    GithubConnectionTokenService,
    GithubOAuthError,
    GithubOAuthService,
)

logger = logging.getLogger(__name__)

__all__ = ['OrgsView']


class OrgsView(APIView):
    """`GET /api/github/orgs/` — organizations the connected GitHub
    account belongs to. Powers the scope dropdown inside the repo
    picker so apprentices can switch between their personal account
    and any org they're a member of."""

    permission_classes = [IsAuthenticated]

    @extend_schema(responses=GithubOrgSerializer(many=True))
    def get(self, request: Request) -> Response:
        connection = (
            GithubConnection.objects
            .filter(user=request.user)
            .exclude(access_token='')
            .first()
        )
        if connection is None:
            return Response(
                {'detail': 'No GitHub connection.'},
                status=status.HTTP_409_CONFLICT,
            )
        try:
            raw = GithubOAuthService.fetch_orgs(GithubConnectionTokenService().fresh_token(connection))
        except (GithubAuthError, GithubForbiddenError):
            connection.delete()
            return Response(
                {'detail': 'GitHub access expired. Reconnect to continue.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        except GithubOAuthError:
            logger.warning('github turned down a request', exc_info=True)
            return Response(
                {'detail': GithubOAuthError.DETAIL},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        shaped = [
            {
                'id': str(o['id']),
                'login': o['login'],
                'avatar_url': o['avatar_url'],
            }
            for o in raw
        ]
        return Response(GithubOrgSerializer(shaped, many=True).data)


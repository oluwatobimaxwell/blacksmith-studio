from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from clients.github import GithubAuthError, GithubClientError, GithubForbiddenError

from apps.github.models import GithubConnection
from apps.github.serializers import (
    RepoAvailabilityQuerySerializer,
    RepoAvailabilitySerializer,
)
from apps.github.services import GithubConnectionTokenService, RepoAvailabilityService

__all__ = ['RepoAvailabilityView']


class RepoAvailabilityView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        parameters=[
            OpenApiParameter(
                name='name', type=str, required=True,
                description='The new repository name to check.',
            ),
            OpenApiParameter(
                name='owner', type=str, required=False,
                description='The account or organisation it would be created on. Omit for their own account.',
            ),
        ],
        responses=RepoAvailabilitySerializer,
        description=(
            "Whether a repository name is free on the caller's GitHub "
            'account, or on the organisation named, with the nearest '
            'free variant when it is not.'
        ),
    )
    def get(self, request: Request) -> Response:
        query = RepoAvailabilityQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)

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

        token = GithubConnectionTokenService().fresh_token(connection)
        owner = query.validated_data['owner'] or connection.github_username
        service = RepoAvailabilityService(token, owner)
        try:
            result = service.check(query.validated_data['name'])
        except (GithubAuthError, GithubForbiddenError):
            return Response(
                {'detail': 'GitHub access expired. Reconnect to continue.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        except GithubClientError:
            return Response(
                {'detail': "We couldn't reach GitHub. Try again in a moment."},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        return Response(RepoAvailabilitySerializer(result).data)

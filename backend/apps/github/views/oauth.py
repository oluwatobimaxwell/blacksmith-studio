import logging

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.projects.access import ProjectAccess
from apps.projects.models import Project

from apps.github.models import GithubConnection
from apps.github.serializers import (
    ConnectInputSerializer,
    GithubConnectionSerializer,
    OauthUrlSerializer,
    ProjectGithubStatusSerializer,
)
from apps.github.services import (
    GithubConnectionTokenService,
    GithubNotConfiguredError,
    GithubOAuthError,
    GithubOAuthService,
    ProjectGithubStatusService,
)

logger = logging.getLogger(__name__)

__all__ = [
    'ConnectionView',
    'ConnectionStatusView',
    'OauthUrlView',
    'ConnectView',
]


def _connection_for(request: Request) -> GithubConnection | None:
    """Rows with a blanked `access_token` are treated as "no
    connection" — same predicate every other credential-consuming
    site uses (`UserOAuthProvider._connection_for`,
    `ProjectGithubStatusService._oauth_layer`,
    `LiveConnection.of`). Otherwise the Settings
    page renders "connected as @octocat" for a user whose OAuth grant
    was cleared by the self-heal, while every actual GitHub action
    prompts them to reconnect — the contradiction that made the
    regression so confusing to users."""
    return (
        GithubConnection.objects
        .filter(user=request.user)
        .exclude(access_token='')
        .first()
    )


class ConnectionView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=GithubConnectionSerializer)
    def get(self, request: Request) -> Response:
        connection = _connection_for(request)
        if connection is None:
            return Response(status=status.HTTP_204_NO_CONTENT)
        return Response(GithubConnectionSerializer(connection).data)

    @extend_schema(responses={204: None})
    def delete(self, request: Request) -> Response:
        GithubConnection.objects.filter(user=request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ConnectionStatusView(APIView):
    """`GET /api/github/connection/status/` — local-truth GitHub
    integration status. Without `?project_id=` it reports the OAuth
    layer only (global account-settings use case). With `project_id`
    it also reports the App-installation and repo-linkage state.

    Reads only DB state — no live GitHub calls — so transient GitHub
    outages don't flap the connect-your-GitHub banner. Local truth
    stays honest via explicit user actions and webhook self-heal (see
    `ProjectGithubStatusService`).
    """

    permission_classes = [IsAuthenticated]

    @extend_schema(
        parameters=[
            OpenApiParameter(
                name='project_id',
                description=(
                    'Optional project UUID. When set, the response '
                    'also reports the persisted App-installation and '
                    'repo-linkage state for that project. When '
                    'omitted, only the OAuth layer is reported.'
                ),
                required=False,
                type=str,
                location=OpenApiParameter.QUERY,
            ),
        ],
        responses=ProjectGithubStatusSerializer,
    )
    def get(self, request: Request) -> Response:
        project_id = request.query_params.get('project_id') or ''
        if project_id:
            try:
                project = ProjectAccess.get_project(request.user, project_id)
            except Project.DoesNotExist:
                return Response(
                    {'detail': 'Project not found.'},
                    status=status.HTTP_404_NOT_FOUND,
                )
            status_obj = ProjectGithubStatusService.for_project(
                project, user=request.user,
            )
        else:
            status_obj = ProjectGithubStatusService.for_user(request.user)
        return Response(
            ProjectGithubStatusSerializer(status_obj).data,
        )


class OauthUrlView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        parameters=[
            OpenApiParameter(
                name='redirect_uri',
                description=(
                    'Optional callback URL hint — must be on the '
                    'server-side `GITHUB_REDIRECT_URIS` allow-list. '
                    'Lets a non-default frontend app (e.g. the org '
                    'admin) own the OAuth round-trip end-to-end.'
                ),
                required=False,
                type=str,
                location=OpenApiParameter.QUERY,
            ),
        ],
        responses=OauthUrlSerializer,
    )
    def get(self, request: Request) -> Response:
        redirect_uri = request.query_params.get('redirect_uri') or None
        try:
            url = GithubOAuthService.build_authorize_url(
                GithubOAuthService.issue_state(),
                redirect_uri=redirect_uri,
            )
        except GithubNotConfiguredError:
            logger.warning('github sign-in is not set up', exc_info=True)
            return Response(
                {'detail': GithubNotConfiguredError.DETAIL},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except GithubOAuthError:
            logger.warning('github sign-in was turned down', exc_info=True)
            return Response(
                {'detail': GithubOAuthError.DETAIL},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(OauthUrlSerializer({'authorize_url': url}).data)


class ConnectView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=ConnectInputSerializer,
        responses=GithubConnectionSerializer,
    )
    def post(self, request: Request) -> Response:
        input_ser = ConnectInputSerializer(data=request.data)
        input_ser.is_valid(raise_exception=True)
        code = input_ser.validated_data['code']
        state = input_ser.validated_data['state']
        redirect_uri = input_ser.validated_data.get('redirect_uri') or None

        try:
            GithubOAuthService.verify_state(state)
            token = GithubOAuthService.exchange_code(
                code, redirect_uri=redirect_uri,
            )
            github_user = GithubOAuthService.fetch_user(token.access_token)
        except GithubNotConfiguredError:
            logger.warning('github sign-in is not set up', exc_info=True)
            return Response(
                {'detail': GithubNotConfiguredError.DETAIL},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except GithubOAuthError:
            logger.warning('github sign-in was turned down', exc_info=True)
            return Response(
                {'detail': GithubOAuthError.DETAIL},
                status=status.HTTP_400_BAD_REQUEST,
            )

        connection, _ = GithubConnection.objects.update_or_create(
            user=request.user,
            defaults={
                # The refresh token and both lifetimes ride along, so
                # the eight-hour expiry on a GitHub App user token
                # renews itself instead of becoming a reconnect.
                **GithubConnectionTokenService().token_fields(token),
                'github_user_id': github_user.id,
                'github_username': github_user.login,
                'github_avatar_url': github_user.avatar_url,
            },
        )
        # Now that this user has a GitHub login, grant them collaborator
        # access on every project they're a member of (catches the
        # join-then-connect ordering). Idempotent.
        from apps.github.tasks import grant_repo_access_for_user

        grant_repo_access_for_user.delay(request.user.pk)
        return Response(
            GithubConnectionSerializer(connection).data,
            status=status.HTTP_201_CREATED,
        )

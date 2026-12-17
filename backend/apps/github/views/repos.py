import logging

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from clients.github import (
    GithubAuthError,
    GithubForbiddenError,
    GithubRepoNameTakenError,
)

from apps.github.models import GithubConnection
from apps.github.serializers import CreateGithubRepoSerializer, GithubRepoSerializer
from apps.github.services import (
    GithubConnectionTokenService,
    GithubOAuthError,
    GithubOAuthService,
    RepoLinkService,
    RepoOwnerNotAllowedError,
    RepoOwnerService,
    RepoShape,
    app_install_url,
)
from apps.github.signals import repository_created

logger = logging.getLogger(__name__)

__all__ = ['ReposView']



class ReposView(APIView):
    permission_classes = [IsAuthenticated]

    @staticmethod
    def _connection(request: Request) -> GithubConnection | None:
        return (
            GithubConnection.objects
            .filter(user=request.user)
            .exclude(access_token='')
            .first()
        )

    @extend_schema(
        parameters=[
            OpenApiParameter(
                name='q',
                type=str,
                required=False,
                description='Case-insensitive substring filter on full_name.',
            ),
            OpenApiParameter(
                name='org',
                type=str,
                required=False,
                description=(
                    'Org login to scope the listing to. Omit for the '
                    "user's personal repos."
                ),
            ),
            OpenApiParameter(
                name='organization',
                type=str,
                required=False,
                description=(
                    'Workspace id. Marks each repo already linked to a '
                    'project there with `linked_project_name`.'
                ),
            ),
        ],
        responses=GithubRepoSerializer(many=True),
    )
    def get(self, request: Request) -> Response:
        connection = self._connection(request)
        if connection is None:
            return Response(
                {'detail': 'No GitHub connection.'},
                status=status.HTTP_409_CONFLICT,
            )
        query = request.query_params.get('q', '').strip()
        org = request.query_params.get('org', '').strip() or None
        try:
            raw = GithubOAuthService.fetch_repos(
                GithubConnectionTokenService().fresh_token(connection), query=query, org=org,
            )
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
        shaped = [RepoShape.from_github(r) for r in raw]
        organization = request.query_params.get('organization', '').strip()
        if organization:
            linked = RepoLinkService(request.user, organization).linked_names(
                [repo['full_name'] for repo in shaped],
            )
            for repo in shaped:
                repo['linked_project_name'] = linked.get(
                    repo['full_name'].lower(), '',
                )
        return Response(GithubRepoSerializer(shaped, many=True).data)

    @extend_schema(
        request=CreateGithubRepoSerializer,
        responses={201: GithubRepoSerializer},
        description=(
            'Create a repository on the caller\'s GitHub account, or in '
            'an organisation Blacksmith is installed on, and return it. '
            'Answers 403 with `github_permission_required` when the '
            'GitHub App has not been granted repository administration '
            'there.'
        ),
    )
    def post(self, request: Request) -> Response:
        # Payload first: a malformed name should not cost a query.
        payload = CreateGithubRepoSerializer(data=request.data)
        payload.is_valid(raise_exception=True)

        connection = self._connection(request)
        if connection is None:
            return Response(
                {'detail': 'No GitHub connection.'},
                status=status.HTTP_409_CONFLICT,
            )

        token = GithubConnectionTokenService().fresh_token(connection)
        org: str | None = None
        try:
            org = RepoOwnerService(token, connection.github_username).org_for(
                payload.validated_data['owner'],
            )
            repo = GithubOAuthService.create_repo(
                token,
                name=payload.validated_data['name'],
                private=payload.validated_data['private'],
                description=payload.validated_data.get('description', ''),
                org=org,
            )
        except RepoOwnerNotAllowedError:
            return Response(
                {
                    'owner': [
                        'Blacksmith isn\u2019t installed on that organisation. '
                        'Pick another account, or install it there first.'
                    ],
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        except GithubRepoNameTakenError:
            # 409 rather than 502: nothing is broken, they already
            # have one of these. `code` so the form can put the
            # message on the field and offer a name that is free.
            name = payload.validated_data['name']
            holder = f'{org} already has' if org else 'You already have'
            return Response(
                {
                    'detail': (
                        f'{holder} a repository called '
                        f'\u201c{name}\u201d. Pick another name, or '
                        'open it on GitHub and use that one instead.'
                    ),
                    'code': 'repo_name_taken',
                },
                status=status.HTTP_409_CONFLICT,
            )
        except GithubForbiddenError:
            # Distinct from an expired token: the connection is fine,
            # and reconnecting would produce another token with the
            # same nothing behind it. A user-to-server token holds
            # whatever the App's installations hold, so this is what
            # "connected, never installed" looks like at the far end.
            # `code` tells the client to ask for the install rather
            # than for a reconnect, and `install_url` is where.
            where = f'the {org} organisation' if org else 'your GitHub account'
            return Response(
                {
                    'detail': (
                        f'Blacksmith needs access to {where} before it '
                        'can create repositories there. Give it access '
                        'and this will work.'
                    ),
                    'code': 'github_permission_required',
                    'install_url': app_install_url(),
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        except GithubAuthError:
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

        repository_created.send(sender=ReposView, user=request.user)
        return Response(
            GithubRepoSerializer(RepoShape.from_github(repo)).data,
            status=status.HTTP_201_CREATED,
        )


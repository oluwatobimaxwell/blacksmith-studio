"""`GET /api/github/installation/` — is the App on their account?

Connecting GitHub and installing the App are two different grants, and
people arrive with only the first. The connection authorises us to act
as them; the token it yields is a user-to-server token, which carries
no permissions of its own — GitHub gives it exactly what the App's
installations give it. With no installation on their account every
write comes back 403, including the one the setup wizard opens with:
creating their repository.

So this is the question the repository step has to be able to ask
before it offers to create anything, and the answer carries the place
to go and fix it.
"""

from __future__ import annotations

from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from clients.github import GithubClient
from clients.github.errors import (
    GithubAuthError,
    GithubClientError,
    GithubForbiddenError,
)

from apps.github.models import GithubConnection
from apps.github.serializers import GithubInstallationSerializer
from apps.github.services import GithubConnectionTokenService, app_install_url

__all__ = ['GithubInstallationView']


class GithubInstallationView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        operation_id='github_installation_retrieve',
        summary='Whether the Blacksmith App is on the caller\'s account',
        description=(
            'Reports whether the GitHub App is installed on the '
            'caller’s own GitHub account, and where to install it. '
            'An install on one of their organisations does not count '
            'here: what this gates is acting on their personal '
            'account, which is where the wizard creates repositories.'
        ),
        responses={
            200: GithubInstallationSerializer,
            409: OpenApiResponse(description='No GitHub connection.'),
        },
    )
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
            installations = GithubClient(
                GithubConnectionTokenService().fresh_token(connection),
            ).list_user_installations()
        except (GithubAuthError, GithubForbiddenError):
            # Same self-heal every other read site runs: a connection
            # GitHub no longer honours has to stop reading as
            # connected, or the page says "connected as @them" beside
            # a button that 401s.
            connection.delete()
            return Response(
                {'detail': 'GitHub access expired. Reconnect to continue.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        except GithubClientError as exc:
            return Response(
                {'detail': exc.message},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        account = (connection.github_username or '').lower()
        installed = any(
            (i.account_login or '').lower() == account
            for i in installations
        )
        return Response(
            GithubInstallationSerializer({
                'installed': installed,
                'install_url': app_install_url(),
            }).data,
        )

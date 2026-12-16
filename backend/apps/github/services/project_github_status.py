"""Local-truth GitHub connection status.

`ProjectGithubStatusService` reads the three layers of state we track
in our own DB — the `GithubConnection` row (OAuth grant), the
project's `github_installation_id` (App installation), and the
project's `repo_full_name` (repo linkage) — and reports the first
missing layer.

We deliberately do **not** probe GitHub live from this service. The
banner that surfaces the "connect your GitHub" CTA is rendered on
every project view; a live-probe implementation flapped the CTA on
top of any transient 5xx / rate-limit / secondary-rate-limit event
and nagged the apprentice into reconnecting an integration that was
never broken.

Local truth stays honest because the events that legitimately
disconnect us all mutate the DB:

  - Explicit user disconnect  → `ConnectionView.delete` removes the
    `GithubConnection` row.
  - App uninstalled           → the `installation` / `installation
    _repositories` webhooks null `project.github_installation_id`
    (see `WebhookDispatcher`).
  - Stale installation seen from a downstream backend call → callers
    hitting 404/401 on `mint_installation_token` route through
    `clear_stale_installation` below to null the id.

If OAuth is revoked on github.com out-of-band without a webhook, we
won't know until the next authenticated call fails — that's a
conscious trade-off: honest silence beats a flapping banner.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass

from apps.projects.models import Project

from apps.github.models import GithubConnection

__all__ = [
    'AppLayer',
    'OAuthLayer',
    'ProjectGithubStatus',
    'ProjectGithubStatusService',
    'RepoLayer',
    'StatusReason',
]

logger = logging.getLogger('apps.github.project_github_status')


class StatusReason:
    """The first missing layer. `ok` means every layer is present in
    the DB. Defined as constants so the serializer's `ChoiceField`
    can declare them without enum import gymnastics."""

    OK = 'ok'
    OAUTH_MISSING = 'oauth_missing'
    APP_MISSING = 'app_missing'
    REPO_MISSING = 'repo_missing'

    ALL = (
        OK,
        OAUTH_MISSING,
        APP_MISSING,
        REPO_MISSING,
    )


@dataclass(frozen=True, slots=True)
class OAuthLayer:
    connected: bool
    username: str = ''
    avatar_url: str = ''


@dataclass(frozen=True, slots=True)
class AppLayer:
    installed: bool
    installation_id: int | None = None


@dataclass(frozen=True, slots=True)
class RepoLayer:
    linked: bool
    full_name: str = ''
    accessible: bool = False


@dataclass(frozen=True, slots=True)
class ProjectGithubStatus:
    """The dataclass returned by `ProjectGithubStatusService`. The
    `app` and `repo` layers are `None` for user-only checks (no
    project context); the serializer omits them in that case."""

    is_connected: bool
    reason: str
    oauth: OAuthLayer
    app: AppLayer | None = None
    repo: RepoLayer | None = None


class ProjectGithubStatusService:
    """DB-only status reader.

    `for_user` answers "does this apprentice have an OAuth grant?".
    `for_project` additionally answers "is the App installed and a
    repo linked on this project?".

    The OAuth layer always reflects the *caller* — each teammate needs
    their own grant to receive collaborator access on the linked repo,
    so a non-owner viewer should see their own connect-your-GitHub
    state, not the owner's.
    """

    @classmethod
    def for_user(cls, user) -> ProjectGithubStatus:
        oauth = cls._oauth_layer(user)
        reason = StatusReason.OK if oauth.connected else StatusReason.OAUTH_MISSING
        return ProjectGithubStatus(
            is_connected=oauth.connected,
            reason=reason,
            oauth=oauth,
        )

    @classmethod
    def for_project(
        cls, project: Project, *, user=None,
    ) -> ProjectGithubStatus:
        oauth_user = user if user is not None else project.user
        oauth = cls._oauth_layer(oauth_user)
        app = AppLayer(
            installed=bool(project.github_installation_id),
            installation_id=project.github_installation_id,
        )
        repo = RepoLayer(
            linked=bool(project.repo_full_name),
            full_name=project.repo_full_name or '',
            # No live probe — if the repo is linked we trust it. The
            # webhook path clears `github_installation_id` when the
            # App loses access, which flips this to APP_MISSING.
            accessible=bool(project.repo_full_name),
        )
        reason = cls._reason_for_project(oauth, app, repo)
        return ProjectGithubStatus(
            is_connected=(reason == StatusReason.OK),
            reason=reason,
            oauth=oauth,
            app=app,
            repo=repo,
        )

    @classmethod
    def clear_stale_installation(cls, project: Project) -> None:
        """Self-heal helper for backend services that catch
        `GithubAuthError`/`GithubNotFoundError` on an installation
        token call. Nulls `github_installation_id` so the status
        service starts reporting APP_MISSING immediately. Idempotent."""
        if project.github_installation_id is None:
            return
        project.github_installation_id = None
        project.save(update_fields=['github_installation_id'])
        logger.info(
            'project_github_status: nulled stale installation_id for '
            'project=%s',
            project.id,
        )

    @staticmethod
    def _oauth_layer(user) -> OAuthLayer:
        """Empty-token rows are treated as "no connection" — same
        predicate `UserOAuthProvider._connection_for` uses. The
        credential registry's OAuth self-heal blanks `access_token`
        when GitHub rejects it, so a stale row with no token means
        the user's grant is dead and the FE should render the
        reconnect prompt, not "connected"."""
        connection = (
            GithubConnection.objects
            .filter(user=user)
            .exclude(access_token='')
            .first()
        )
        if connection is None:
            return OAuthLayer(connected=False)
        return OAuthLayer(
            connected=True,
            username=connection.github_username or '',
            avatar_url=connection.github_avatar_url or '',
        )

    @staticmethod
    def _reason_for_project(
        oauth: OAuthLayer, app: AppLayer, repo: RepoLayer,
    ) -> str:
        if not oauth.connected:
            return StatusReason.OAUTH_MISSING
        if not repo.linked:
            return StatusReason.REPO_MISSING
        if not app.installed:
            return StatusReason.APP_MISSING
        return StatusReason.OK

"""`RepoAccessService` — grant project teammates access to the shared
GitHub repository.

Multi-user projects share one repo (the owner's fork / selected repo).
Every active member needs to be a collaborator so they can clone,
push, and open PRs. We add them using the OWNER's OAuth token — the
owner has admin on their own repo; a member's own token cannot grant
access.

Both sides must have connected GitHub: the owner (to authorize the
add) and the member (so we know their GitHub login). The grant is
therefore driven from two triggers — a member finishing onboarding,
and anyone connecting GitHub — and is idempotent, so whichever lands
second completes the link.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from clients.github import GithubClient, GithubClientError

from apps.github.services.live_connection import LiveConnection

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser


logger = logging.getLogger(__name__)


class RepoAccessService:
    @staticmethod
    def grant(*, project: 'Project', member: 'CustomUser') -> bool:
        """Add `member` as a collaborator on `project`'s repo. Returns
        True when the invite was sent (or already in place), False when
        a precondition is missing (no repo, owner/member GitHub not
        connected). Never raises for the missing-precondition case —
        the caller retries on the next trigger."""
        repo = (project.repo_full_name or '').strip()
        if not repo:
            return False

        owner_conn = LiveConnection.of(project.user)
        member_conn = LiveConnection.of(member)
        if owner_conn is None or member_conn is None:
            return False

        # Don't invite the owner to their own repo.
        if member_conn.github_user_id == owner_conn.github_user_id:
            return True

        try:
            GithubClient(_fresh_token(owner_conn)).add_collaborator(
                repo, member_conn.github_username, permission='push',
            )
        except GithubClientError as exc:
            logger.warning(
                'repo_access: could not add %s to %s — %s',
                member_conn.github_username, repo, exc.message[:200],
            )
            return False
        return True

    @classmethod
    def grant_all_memberships(cls, *, member: 'CustomUser') -> int:
        """Grant repo access on every active project the member belongs
        to. Called when the member connects GitHub — catches projects
        they'd already joined before connecting."""
        from apps.projects.access import ProjectAccess

        granted = 0
        for project in ProjectAccess.projects_for(member).select_related('user'):
            if cls.grant(project=project, member=member):
                granted += 1
        return granted

    @staticmethod
    def revoke(*, project: 'Project', member: 'CustomUser') -> bool:
        """Drop `member` from `project`'s repo. Returns True when the
        remove call landed (or was a no-op because the linkage was
        never there), False when a precondition is missing (no repo,
        owner/member GitHub not connected). Never raises for the
        missing-precondition case; the ex-member simply keeps whatever
        collaborator state GitHub had until the linkage is repaired."""
        repo = (project.repo_full_name or '').strip()
        if not repo:
            return False

        owner_conn = LiveConnection.of(project.user)
        member_conn = LiveConnection.of(member)
        if owner_conn is None or member_conn is None:
            return False

        # The owner isn't a collaborator on their own repo — nothing
        # to revoke, and calling remove_collaborator on the owner
        # login would be a semantic error.
        if member_conn.github_user_id == owner_conn.github_user_id:
            return True

        try:
            GithubClient(_fresh_token(owner_conn)).remove_collaborator(
                repo, member_conn.github_username,
            )
        except GithubClientError as exc:
            logger.warning(
                'repo_access: could not remove %s from %s — %s',
                member_conn.github_username, repo, exc.message[:200],
            )
            return False
        return True


def _fresh_token(connection) -> str:
    """The connection's access token, renewed first if it has aged out.
    App user tokens last eight hours, so reading the column raw hands
    callers a dead token from a grant that is perfectly healthy."""
    from apps.github.services.connection_tokens import GithubConnectionTokenService

    return GithubConnectionTokenService().fresh_token(connection)

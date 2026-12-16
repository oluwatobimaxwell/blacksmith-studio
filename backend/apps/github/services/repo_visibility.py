from __future__ import annotations

import logging
from datetime import timedelta
from typing import Iterable

from django.db.models import Q, QuerySet
from django.utils import timezone

from apps.projects.models import Project
from clients.github import GithubClient
from clients.github.errors import GithubClientError, GithubNotFoundError

__all__ = ['RepoVisibilityService']

logger = logging.getLogger(__name__)


class RepoVisibilityService:
    """Whether each project's repository is open to anyone, asked of
    GitHub without credentials and kept on the project. A repository
    GitHub will not show a stranger is private, whatever the reason."""

    STALE_AFTER = timedelta(days=1)

    def __init__(self, client: GithubClient | None = None) -> None:
        self._client = client or GithubClient.anonymous()

    def refresh_stale(self) -> int:
        """Every project not asked about in the last day."""
        cutoff = timezone.now() - self.STALE_AFTER
        return self.refresh(self._with_repo().filter(
            Q(repo_visibility_checked_at__isnull=True) | Q(repo_visibility_checked_at__lt=cutoff),
        ))

    def refresh_for_user(self, user_id) -> int:
        """Every project this person is a member of, whenever asked."""
        return self.refresh(self._with_repo().filter(memberships__user_id=user_id).distinct())

    def refresh(self, projects: Iterable[Project]) -> int:
        checked = 0
        for project in projects:
            is_public = self._is_public(project.repo_full_name)
            if is_public is None:
                continue
            project.repo_is_public = is_public
            project.repo_visibility_checked_at = timezone.now()
            project.save(update_fields=['repo_is_public', 'repo_visibility_checked_at'])
            checked += 1
        return checked

    def _is_public(self, full_name: str) -> bool | None:
        try:
            return not self._client.get_repo(full_name).private
        except GithubNotFoundError:
            return False
        except GithubClientError:
            logger.warning('Could not read the visibility of %s', full_name, exc_info=True)
            return None

    @staticmethod
    def _with_repo() -> QuerySet[Project]:
        return Project.objects.exclude(repo_full_name='')

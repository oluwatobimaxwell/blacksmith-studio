from __future__ import annotations

import re

from django.db.models import Q

from apps.projects.models import Project

__all__ = ['ProjectLookup']


class ProjectLookup:
    @staticmethod
    def by_repo_full_name(repo_full_name: str) -> Project | None:
        if not repo_full_name:
            return None
        return Project.objects.filter(repo_full_name=repo_full_name).first()

    @staticmethod
    def set_installation_id(
        repo_full_name: str, installation_id: int,
    ) -> int:
        """Stamp `github_installation_id` on projects matching the repo,
        but only when their existing pointer is empty or already equal
        to `installation_id`. A fresh install from one user no longer
        trampling another user's wired installation on the same repo.
        """
        if not repo_full_name or not installation_id:
            return 0
        return Project.objects.filter(
            Q(repo_full_name__iexact=repo_full_name)
            & (
                Q(github_installation_id__isnull=True)
                | Q(github_installation_id=installation_id)
            ),
        ).update(github_installation_id=installation_id)

    @staticmethod
    def clear_installation_id(
        installation_id: int,
        repo_full_names: list[str] | None = None,
    ) -> int:
        """Null `github_installation_id` on every project whose pointer
        matches `installation_id`. Tighten to a repo subset when given
        — used by `installation_repositories.removed` to clear only
        the unlinked repos while leaving the rest stamped.
        """
        if not installation_id:
            return 0
        qs = Project.objects.filter(github_installation_id=installation_id)
        if repo_full_names:
            escaped = [re.escape(r) for r in repo_full_names if r]
            if not escaped:
                return 0
            qs = qs.filter(
                repo_full_name__iregex=r'^(' + '|'.join(escaped) + r')$',
            )
        return qs.update(github_installation_id=None)

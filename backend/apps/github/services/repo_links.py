from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.users.models import CustomUser

__all__ = ['RepoLinkService']


class RepoLinkService:
    """Which repositories already carry a project in a workspace. A
    workspace allows one project per repo, so the picker marks these
    rather than letting the create call refuse them at the end."""

    def __init__(self, user: 'CustomUser', organization_id: str) -> None:
        self._user = user
        self._organization_id = organization_id

    def linked_names(self, full_names: list[str]) -> dict[str, str]:
        """Project name by lower-cased repo full name."""
        from apps.projects.access import ProjectAccess

        if not full_names:
            return {}
        wanted = {name.lower() for name in full_names}
        rows = (
            ProjectAccess.projects_for(self._user)
            .filter(organization_id=self._organization_id)
            .exclude(repo_full_name='')
            .values_list('repo_full_name', 'name')
            .distinct()
        )
        return {
            repo.lower(): name for repo, name in rows if repo.lower() in wanted
        }

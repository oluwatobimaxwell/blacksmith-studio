"""Which slice of a user's work `UserStatsService` counts."""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.projects.models import Project


@dataclass(frozen=True, slots=True)
class UserStatsScope:
    """One project, one workspace, or (both unset) every project."""

    project: 'Project | None' = None
    organization_id: object | None = None

    def narrow(self, queryset, project_path: str):
        if self.project is not None:
            return queryset.filter(**{project_path: self.project})
        if self.organization_id is not None:
            return queryset.filter(
                **{f'{project_path}__organization_id': self.organization_id},
            )
        return queryset

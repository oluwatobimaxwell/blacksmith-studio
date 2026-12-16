"""`Disciplines` — a workspace's disciplines, read once and kept until its admins change them, and the one a member holds."""

from __future__ import annotations

from typing import TYPE_CHECKING

from django.core.cache import cache

from apps.organizations.disciplines.discipline import Discipline
from apps.organizations.disciplines.workspace_disciplines import WorkspaceDisciplines
from apps.projects.access import ProjectAccess
from apps.projects.models.project import Specialization
from utils.choice_label import choice_label

if TYPE_CHECKING:
    from apps.projects.models import Project, ProjectMembership

__all__ = ['Disciplines']

_BUILT_IN_ONLY = WorkspaceDisciplines()


class Disciplines:
    @staticmethod
    def of_workspace(organization_id) -> WorkspaceDisciplines:
        """A workspace's disciplines; a project in no workspace has the built-in ones."""
        if organization_id is None:
            return _BUILT_IN_ONLY
        return cache.get_or_set(Disciplines._cache_key(organization_id), lambda: Disciplines._read(organization_id), None)

    @staticmethod
    def forget(organization_id) -> None:
        """Called by whatever changes a workspace's disciplines, so the next read sees the change."""
        cache.delete(Disciplines._cache_key(organization_id))

    @classmethod
    def of(cls, membership: ProjectMembership, project: Project) -> Discipline | None:
        """The discipline a member holds: the one they picked, else the one their focus (or the project's) names, else none."""
        disciplines = cls.of_workspace(project.organization_id)
        return disciplines.get(membership.discipline) or disciplines.get(cls._focus(membership, project))

    @classmethod
    def label_of(cls, membership: ProjectMembership, project: Project) -> str:
        """What to call a member's work: their discipline, else a focus that is no discipline (an open track) by its own name."""
        discipline = cls.of(membership, project)
        return discipline.label if discipline else choice_label(Specialization, cls._focus(membership, project))

    @classmethod
    def builds(cls, membership: ProjectMembership, project: Project) -> bool:
        """Whether a member takes tickets to build: everyone but those whose discipline is not the code."""
        discipline = cls.of(membership, project)
        return discipline is None or discipline.writes_code

    @staticmethod
    def _focus(membership: ProjectMembership, project: Project) -> str:
        return ProjectAccess.training_identity_of(membership, project)[1]

    @staticmethod
    def _cache_key(organization_id) -> str:
        return f'disciplines:{organization_id}'

    @staticmethod
    def _read(organization_id) -> WorkspaceDisciplines:
        from apps.organizations.models import CustomDiscipline, HiddenDiscipline

        custom = tuple(
            Discipline(row.key, row.label, focus=row.focus, description=row.description, is_custom=True)
            for row in CustomDiscipline.objects.filter(organization_id=organization_id)
        )
        hidden = frozenset(HiddenDiscipline.objects.filter(organization_id=organization_id).values_list('key', flat=True))
        return WorkspaceDisciplines(custom, hidden)

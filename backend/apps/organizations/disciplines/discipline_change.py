"""`DisciplineChange` — a member's discipline set: the discipline kept, and the engineering focus it names with it."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.organizations.disciplines.discipline import Discipline

if TYPE_CHECKING:
    from apps.projects.models import ProjectMembership

__all__ = ['DisciplineChange']


class DisciplineChange:
    #: What a discipline change touches, to save.
    FIELDS = ('discipline', 'specialization')

    @staticmethod
    def apply(membership: ProjectMembership, discipline: Discipline | None) -> None:
        """Sets the discipline and, for an engineering one, its focus. With no discipline (a focus answered on its own) the discipline
        goes, as it no longer says what they do, and the focus decides."""
        membership.discipline = discipline.key if discipline else ''
        if discipline is not None and discipline.focus:
            membership.specialization = discipline.focus

"""`CustomDisciplines` — a workspace's admins making, changing and deleting their own disciplines."""

from __future__ import annotations

import uuid

from django.db import transaction

from apps.organizations.exceptions import DisciplineRefused
from apps.organizations.models import CustomDiscipline
from apps.organizations.disciplines import FALLBACK_DISCIPLINE_KEY, Disciplines
from apps.projects.models import ProjectMembership
from apps.projects.models.project import project_specializations

__all__ = ['CustomDisciplines']


class CustomDisciplines:
    def create(self, *, organization_id, label: str, description: str = '', focus: str = '') -> CustomDiscipline:
        label = self._checked(organization_id, label, focus)
        discipline = CustomDiscipline.objects.create(
            organization_id=organization_id, key=f'c-{uuid.uuid4().hex[:10]}', label=label, description=description,
            focus=focus,
        )
        Disciplines.forget(organization_id)
        return discipline

    def update(self, discipline: CustomDiscipline, *, label: str, description: str, focus: str) -> CustomDiscipline:
        discipline.label = self._checked(discipline.organization_id, label, focus, keeping=discipline.key)
        discipline.description = description
        discipline.focus = focus
        discipline.save(update_fields=['label', 'description', 'focus', 'updated_at'])
        Disciplines.forget(discipline.organization_id)
        return discipline

    @transaction.atomic
    def delete(self, discipline: CustomDiscipline) -> int:
        """Deletes the discipline; whoever held it is given the fallback discipline. Returns how many were moved."""
        moved = ProjectMembership.objects.filter(project__organization_id=discipline.organization_id, discipline=discipline.key).update(
            discipline=FALLBACK_DISCIPLINE_KEY,
        )
        organization_id = discipline.organization_id
        discipline.delete()
        Disciplines.forget(organization_id)
        return moved

    @staticmethod
    def _checked(organization_id, label: str, focus: str, *, keeping: str = '') -> str:
        label = label.strip()
        if not label:
            raise DisciplineRefused('Give the discipline a name.')
        if focus and focus not in project_specializations():
            raise DisciplineRefused('Pick one of the engineering focuses, or none.')
        taken = {
            discipline.label.casefold() for discipline in Disciplines.of_workspace(organization_id).all() if discipline.key != keeping
        }
        if label.casefold() in taken:
            raise DisciplineRefused(f'There is already a discipline called {label}.')
        return label

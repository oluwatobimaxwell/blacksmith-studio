"""`DisciplineSettings` — a workspace's disciplines as its Disciplines settings list them, each with how many people hold it."""

from __future__ import annotations

from django.db.models import Count

from apps.organizations.disciplines import FALLBACK_DISCIPLINE_KEY, Disciplines
from apps.projects.models import ProjectMembership

__all__ = ['DisciplineSettings']


class DisciplineSettings:
    def rows(self, organization_id) -> list[dict]:
        disciplines = Disciplines.of_workspace(organization_id)
        held = dict(
            ProjectMembership.objects.active()
            .filter(project__organization_id=organization_id)
            .exclude(discipline='')
            .values_list('discipline')
            .annotate(n=Count('id'))
        )
        return [
            {
                'key': discipline.key,
                'label': discipline.label,
                'description': discipline.description,
                'focus': discipline.focus,
                'writes_code': discipline.writes_code,
                'is_custom': discipline.is_custom,
                'is_hidden': discipline.key in disciplines.hidden,
                'is_fallback': discipline.key == FALLBACK_DISCIPLINE_KEY,
                'holders': held.get(discipline.key, 0),
            }
            for discipline in disciplines.all()
        ]

    def row(self, organization_id, key: str) -> dict:
        return next(row for row in self.rows(organization_id) if row['key'] == key)

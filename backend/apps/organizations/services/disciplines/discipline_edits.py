"""`DisciplineEdits` — a workspace's admins changing one discipline: renaming their own, or hiding a built-in one their
people don't use, or showing it again."""

from __future__ import annotations

from apps.organizations.exceptions import DisciplineRefused
from apps.organizations.models import CustomDiscipline, HiddenDiscipline
from apps.organizations.services.disciplines.custom_disciplines import CustomDisciplines
from apps.organizations.disciplines import BUILT_IN_DISCIPLINES, FALLBACK_DISCIPLINE_KEY, Disciplines

__all__ = ['DisciplineEdits']


class DisciplineEdits:
    def change(self, *, organization_id, key: str, data: dict) -> None:
        """A custom discipline takes a new name, description or focus; a built-in one is only hidden or shown."""
        custom = CustomDiscipline.objects.filter(organization_id=organization_id, key=key).first()
        if custom is not None:
            CustomDisciplines().update(
                custom,
                label=data.get('label', custom.label),
                description=data.get('description', custom.description),
                focus=data.get('focus', custom.focus),
            )
        elif 'is_hidden' in data:
            self.set_hidden(organization_id=organization_id, key=key, hidden=data['is_hidden'])
        else:
            raise DisciplineRefused('A built-in discipline can be hidden, not renamed.')

    def set_hidden(self, *, organization_id, key: str, hidden: bool) -> None:
        if key not in {discipline.key for discipline in BUILT_IN_DISCIPLINES}:
            raise DisciplineRefused('Only a built-in discipline can be hidden; delete one of your own instead.')
        if hidden and key == FALLBACK_DISCIPLINE_KEY:
            raise DisciplineRefused('This discipline is given to people whose discipline is deleted, so it stays.')
        if hidden:
            HiddenDiscipline.objects.get_or_create(organization_id=organization_id, key=key)
        else:
            HiddenDiscipline.objects.filter(organization_id=organization_id, key=key).delete()
        Disciplines.forget(organization_id)

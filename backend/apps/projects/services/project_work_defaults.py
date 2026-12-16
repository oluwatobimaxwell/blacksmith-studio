"""`ProjectWorkDefaults` — how a new project starts working."""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.projects.models import Project

__all__ = ['ProjectWorkDefaults']

#: Everything a professional project starts with turned on: tickets can go to AI teammates, are tested, and have
#: their design reviewed.
WORK_SWITCHES = ('ai_teammates_enabled', 'qa_enabled', 'design_review_enabled')


class ProjectWorkDefaults:
    @staticmethod
    def apply(project: 'Project', given: dict) -> None:
        """A professional project starts with every way of working on, except any its creator set themselves. A
        learning project keeps them off: its tickets cannot go to a teammate."""
        if not project.is_professional:
            return
        unset = [switch for switch in WORK_SWITCHES if switch not in given]
        if not unset:
            return
        for switch in unset:
            setattr(project, switch, True)
        project.save(update_fields=[*unset, 'updated_at'])

"""Planning a project's sprints: opening, editing and committing them in
the Sprint Studio, at any point in their life.

Its own slug rather than a reuse of `can_manage_project`, which today it
simply inherits: who runs the sprints and who governs the project are
different questions, and the day they part only this class changes.
"""

from __future__ import annotations

from utils.capabilities.orchestrator import Capabilities
from utils.capabilities.project.can_manage_project import CanManageProject


@Capabilities.register
class CanManageSprints(CanManageProject):
    slug = 'can_manage_sprints'
    description = "Plan this project's sprints: open, edit and commit them in the Sprint Studio."

    DENIED_REASON = 'Only people who manage this project can change its sprints.'

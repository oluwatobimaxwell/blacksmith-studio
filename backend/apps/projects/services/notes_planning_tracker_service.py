"""`NotesPlanningTrackerService` — advances every `captured` note for
a project to `in_brief` after the planner has considered them.

Informational transition, not gating: the next planning cycle still
re-reads `in_brief` notes (see `NotesForPlannerService`). The state
flip just records "this was on the table for the planner" so the
apprentice can tell at a glance which notes have already had air
time.
"""

from __future__ import annotations

from apps.projects.models import Project, ProjectNote
from apps.projects.models.note import NoteState


class NotesPlanningTrackerService:
    @staticmethod
    def mark_considered(project: Project) -> int:
        return (
            ProjectNote.objects
            .filter(project=project, state=NoteState.CAPTURED)
            .update(state=NoteState.IN_BRIEF)
        )

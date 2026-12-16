"""`NotesForPlannerService` — supplies the planning + task-drafting
LLM turns with the apprentice's open notes.

Open = not yet resolved by a merged PR and not yet linked to a task
ready for work. The planner agent reads these as priors so the sprint
brief is grounded in things the apprentice actually noticed; the task
drafter reads them again so it can link specific tasks back to the
notes that motivated them.

`in_brief` notes are still surfaced (informational, not gating) — a
note considered last sprint that didn't make the cut can be
re-promoted next sprint if context has changed.
"""

from __future__ import annotations

from apps.projects.models import Project, ProjectNote
from apps.projects.models.note import NoteState

_OPEN_STATES = (NoteState.CAPTURED, NoteState.IN_BRIEF)


class NotesForPlannerService:
    """Pulls the open-note set for one project, ordered newest-first
    so the planner sees the most recent observations at the top of
    the list."""

    @staticmethod
    def fetch(project: Project) -> list[ProjectNote]:
        return list(
            ProjectNote.objects
            .filter(project=project, state__in=_OPEN_STATES)
            .order_by('-created_at')
        )

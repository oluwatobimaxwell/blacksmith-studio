"""`NotesLinkToTasksService` — writes the task↔note linkage when the
draft planner promotes a note into a concrete task.

Called from inside `TaskService.bulk_create_drafts` so the linkage
lands in the same atomic transaction as the task creation. Notes that
end up linked advance to `in_task`; the task's reverse relation
(`task.notes`) is the "motivated by" surface on the FE.

Silently drops note ids that don't belong to the task's project —
defensive, since the ids come from the LLM and a stray paste from a
neighbouring conversation shouldn't be able to cross project lines.
"""

from __future__ import annotations

from collections.abc import Iterable

from apps.projects.models import ProjectNote
from apps.projects.models.note import NoteState
from apps.sprints.models import Task


class NotesLinkToTasksService:
    @staticmethod
    def link(*, task: Task, note_ids: Iterable[str]) -> int:
        ids = [n for n in (note_ids or []) if n]
        if not ids:
            return 0
        return (
            ProjectNote.objects
            .filter(id__in=ids, project_id=task.sprint.project_id)
            .update(task=task, state=NoteState.IN_TASK)
        )

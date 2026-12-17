"""`NoteResolutionService` — user-driven mark-resolved / reopen for
project notes.

Sits alongside the automatic PR-merge finaliser
(`NotesAddressedByMergeService`) but is triggered from the FE / a
tool call: an apprentice hitting "Resolve" on a note they've dealt
with outside a PR flow, or reopening one they marked too soon.

The two paths are distinguished by `addressed_pr_number`:

  - PR-driven: `state == ADDRESSED` AND `addressed_pr_number` is set.
    Reopen is refused — this is system truth from the merge webhook.
  - Manual:    `state == ADDRESSED` AND `addressed_pr_number` is
    null. Reopen is allowed; the note reverts to `IN_TASK` (if a
    task is still linked) or `CAPTURED`.

Both operations are idempotent — resolve on an already-resolved note
and reopen on an already-open note both no-op cleanly.
"""

from __future__ import annotations

from django.db import transaction
from django.utils import timezone

from apps.projects.models import ProjectNote
from apps.projects.models.note import NoteState
from utils.refusal import Refusal


class NoteResolutionError(Refusal):
    """Raised when a resolution transition is refused (e.g. reopening
    a note that a PR merge closed). Views translate this into a 400
    with the exception message so the FE can surface it cleanly."""


class NoteResolutionService:
    @transaction.atomic
    def mark_resolved(self, *, note: ProjectNote) -> ProjectNote:
        """Flip a note to `ADDRESSED` on user action. Leaves
        `addressed_pr_number` alone so a subsequent reopen can tell
        this apart from a PR-driven merge (which would have stamped
        the pr number). No-op on an already-resolved note — the FE
        can double-fire safely."""
        if note.state == NoteState.ADDRESSED:
            return note
        note.state = NoteState.ADDRESSED
        note.addressed_at = timezone.now()
        note.save(update_fields=[
            'state', 'addressed_at', 'updated_at',
        ])
        return note

    @transaction.atomic
    def reopen(self, *, note: ProjectNote) -> ProjectNote:
        """Revert a manually-resolved note back to its working state.
        Refuses PR-driven resolutions — reopening a note that a PR
        already addressed would silently overwrite audit truth."""
        if note.state != NoteState.ADDRESSED:
            return note
        if note.addressed_pr_number:
            raise NoteResolutionError(
                "This note was closed automatically when its PR merged "
                "— reopening would overwrite the merge record. Reopen "
                "the underlying task instead.",
            )
        # Fall back to the most-work-in-progress state we can honestly
        # reconstruct from what's still on the row. A task link
        # implies it was picked up by the planner and made it into a
        # sprint task; without one, treat it as freshly captured.
        note.state = (
            NoteState.IN_TASK if note.task_id else NoteState.CAPTURED
        )
        note.addressed_at = None
        note.save(update_fields=[
            'state', 'addressed_at', 'updated_at',
        ])
        return note

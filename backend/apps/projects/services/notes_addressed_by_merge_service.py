"""`NotesAddressedByMergeService` — flips every note linked to a
task whose PR just merged into the `addressed` state, stamping the
merging PR's number and the merge timestamp.

Invoked from the GitHub webhook dispatcher right after a PR's status
transitions to `MERGED`. PR↔Task linkage is resolved through the
existing branch-name convention (`TaskLinkage.resolve_by_branch`),
so we don't introduce a new linking mechanism.

Idempotent by construction: re-running on the same PR just rewrites
the same fields on rows that are already `addressed`.
"""

from __future__ import annotations

from django.utils import timezone

from apps.github.models import PullRequest
from apps.github.services.task_linkage import TaskLinkage
from apps.projects.models import ProjectNote
from apps.projects.models.note import NoteState


class NotesAddressedByMergeService:
    @staticmethod
    def run(pull_request: PullRequest) -> int:
        task = pull_request.task or TaskLinkage.resolve_by_branch(
            pull_request.head_branch, project=pull_request.project,
        )
        if task is None:
            return 0
        merged_at = pull_request.merged_at or timezone.now()
        return (
            ProjectNote.objects
            .filter(task=task)
            .exclude(state=NoteState.ADDRESSED)
            .update(
                state=NoteState.ADDRESSED,
                addressed_at=merged_at,
                addressed_pr_number=pull_request.pr_number,
            )
        )

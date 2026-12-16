"""`ProjectDeletionService` — deleting a project, and saying why when
it can't be.

A challenge entry no longer holds its project: deleting the project
withdraws any entry still in a running challenge and leaves a finished
one with its frozen result (`apps.challenges.services.ProjectRelease`).
Any other protected relation still refuses the delete, and that refusal
reaches the client as a 409 naming the obstacle rather than a bare 500.

The guard is a caught `ProtectedError` rather than a check run first.
The happy path then costs no extra query, and there is no second
statement of the rule to drift from the constraints actually in the
database.
"""

from __future__ import annotations

from collections import Counter
from typing import TYPE_CHECKING

from django.db.models import ProtectedError, RestrictedError
from rest_framework import status
from rest_framework.exceptions import APIException

if TYPE_CHECKING:
    from apps.projects.models import Project


class ProjectDeleteBlocked(APIException):
    """409 raised when a protected relation outlives the project.

    Carries `blocked_by` so the client can name the obstacle and offer
    the matching way out, rather than repeating one generic sentence
    whatever is holding the row.
    """

    status_code = status.HTTP_409_CONFLICT
    default_code = 'project_delete_blocked'
    default_detail = (
        "This project can't be deleted because other records still "
        'refer to it.'
    )

    def __init__(self, detail=None, code=None, *, blocked_by=None):
        super().__init__(detail, code)
        self.blocked_by = blocked_by or []


class ProjectDeletionService:
    def delete(self, project: 'Project') -> None:
        """Delete the project, or raise `ProjectDeleteBlocked` naming
        what is holding it."""
        try:
            project.delete()
        except (ProtectedError, RestrictedError) as exc:
            raise self._blocked(exc) from exc

    def _blocked(
        self, exc: ProtectedError | RestrictedError,
    ) -> ProjectDeleteBlocked:
        blockers = self._count_by_model(exc)
        phrase = ', '.join(
            self._describe(model, count) for model, count in blockers
        )
        return ProjectDeleteBlocked(
            detail=(
                f"This project can't be deleted because it is still "
                f'referenced by {phrase}. Archive the project instead.'
            ),
            blocked_by=[
                {'model': model._meta.label_lower, 'count': count}
                for model, count in blockers
            ],
        )

    def _count_by_model(
        self, exc: ProtectedError | RestrictedError,
    ) -> list[tuple[type, int]]:
        blocking = (
            getattr(exc, 'protected_objects', None)
            or getattr(exc, 'restricted_objects', None)
            or ()
        )
        counts = Counter(type(obj) for obj in blocking)
        return sorted(counts.items(), key=lambda pair: pair[0]._meta.label)

    def _describe(self, model: type, count: int) -> str:
        meta = model._meta
        name = meta.verbose_name if count == 1 else meta.verbose_name_plural
        return f'{count} {name}'

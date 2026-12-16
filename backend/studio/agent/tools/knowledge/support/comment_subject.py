"""`CommentSubject` — the object a comment tool is about, named by its kind and id."""

from __future__ import annotations

from typing import Any
from uuid import UUID

from pydantic import Field

from apps.comments.subjects import SubjectNotFound, UnknownSubjectType, subjects

from studio.agent.tools.base import ToolResult

__all__ = ['CommentSubject']


class CommentSubject:
    @staticmethod
    def type_field(description: str) -> Any:
        """The `subject_type` argument, listing the kinds registered when the tool is offered."""
        return Field(
            description=description,
            json_schema_extra=lambda schema: schema.update(enum=subjects.slugs() or ['task']),
        )

    @staticmethod
    def missing(subject_type: str, subject_id: UUID) -> ToolResult | None:
        """Why there is no such object to comment on; None when there is."""
        try:
            subjects.resolve(subject_type, subject_id)
        except UnknownSubjectType:
            return ToolResult.refused(
                'unknown_subject_type',
                f'`{subject_type}` is not a valid subject_type. Use one of: {", ".join(subjects.slugs())}.',
            )
        except SubjectNotFound:
            return ToolResult.refused('subject_not_found', f'No {subject_type} exists with id `{subject_id}`.')
        return None

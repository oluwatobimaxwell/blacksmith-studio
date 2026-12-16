"""What projects takes uploads for: files kept with a project's docs, the files artifacts keep, and pictures on its
whiteboards."""

from __future__ import annotations

from typing import Any

from django.core.exceptions import ValidationError

from apps.uploads.enums import UploadPurpose
from apps.uploads.exceptions import UploadRefused
from apps.uploads.owners import owners

from apps.projects.access import ProjectAccess

__all__ = ['register']


def _project_member(user: Any, owner_id: str) -> str:
    """Anyone on the project, as anyone on it may write its docs."""
    try:
        project = ProjectAccess.projects_for(user).filter(pk=owner_id).first()
    except (ValueError, ValidationError):
        project = None
    if project is None:
        raise UploadRefused('Files can only be added to the docs of a project you are on.')
    return str(project.pk)


def register() -> None:
    owners.register(UploadPurpose.PROJECT_DOC, _project_member)
    owners.register(UploadPurpose.ARTIFACT, _project_member)
    owners.register(UploadPurpose.WHITEBOARD_IMAGE, _project_member)

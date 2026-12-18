"""`ArtifactTypes` — every artifact type, by format, each naming the app that adds it. One not built yet is refused."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.projects.artifacts.artifact_type import ArtifactType
from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.artifacts.types import (
    CanvasWhiteboardType,
    DataType,
    DesignSystemType,
    DesignType,
    DocType,
    FileType,
    PageType,
    SheetType,
    SlidesType,
)
from apps.projects.models.enums.document_format import DocumentFormat

if TYPE_CHECKING:
    from apps.projects.models import Project

__all__ = ['ArtifactTypes']


class ArtifactTypes:
    _types: dict[str, ArtifactType] = {
        kind.format: kind
        for kind in (
            DocType(),
            FileType(),
            PageType(),
            CanvasWhiteboardType(),
            SheetType(),
            SlidesType(),
            DataType(),
            DesignType(),
            DesignSystemType(),
        )
    }

    @classmethod
    def apps(cls) -> list[str]:
        """The apps that add the types, built or not; an uploaded file has none."""
        return [kind.app for kind in cls._types.values() if kind.app]

    @classmethod
    def of(cls, format: str) -> ArtifactType:
        """The type of a format, raising `ArtifactRefused` for one not available yet."""
        kind = cls._types.get(format)
        if kind is None or not kind.is_built:
            raise ArtifactRefused(f'{DocumentFormat(format).label} artifacts are not available yet.')
        return kind

    @classmethod
    def check_new(cls, format: str, project: 'Project') -> None:
        """Raises `ArtifactRefused` unless a new artifact of this format can be written in this project: a type built
        and written, not uploaded, and, past docs and files, in a team's workspace."""
        from apps.organizations.workspace.workspace import Workspace

        kind = cls.of(format)
        label = DocumentFormat(format).label
        if not kind.is_written:
            raise ArtifactRefused(f'{label} artifacts are uploaded, not written.')
        workspace = Workspace.for_project(project)
        if kind.is_team_only and not (workspace is not None and workspace.is_team):
            raise ArtifactRefused(f'{label} artifacts are made in team workspaces only.')

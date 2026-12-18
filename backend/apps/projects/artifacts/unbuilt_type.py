"""`UnbuiltType` — an artifact type whose app is declared but not built yet: `ArtifactTypes.of` refuses it."""

from typing import ClassVar

from apps.projects.artifacts.artifact_type import ArtifactType

__all__ = ['UnbuiltType']


class UnbuiltType(ArtifactType):
    is_built: ClassVar[bool] = False

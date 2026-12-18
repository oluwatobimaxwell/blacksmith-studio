"""`DesignSystemType` — a design system, not built yet."""

from typing import ClassVar

from apps.projects.artifacts.unbuilt_type import UnbuiltType
from apps.projects.models.enums.document_format import DocumentFormat

__all__ = ['DesignSystemType']


class DesignSystemType(UnbuiltType):
    format: ClassVar[str] = DocumentFormat.DESIGN_SYSTEM

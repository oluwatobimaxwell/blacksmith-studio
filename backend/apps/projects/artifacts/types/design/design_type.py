"""`DesignType` — a visual design, not built yet."""

from typing import ClassVar

from apps.projects.artifacts.unbuilt_type import UnbuiltType
from apps.projects.models.enums.document_format import DocumentFormat

__all__ = ['DesignType']


class DesignType(UnbuiltType):
    format: ClassVar[str] = DocumentFormat.DESIGN

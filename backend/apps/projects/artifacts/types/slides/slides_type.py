"""`SlidesType` — a deck, not built yet."""

from typing import ClassVar

from apps.projects.artifacts.unbuilt_type import UnbuiltType
from apps.projects.models.enums.document_format import DocumentFormat

__all__ = ['SlidesType']


class SlidesType(UnbuiltType):
    format: ClassVar[str] = DocumentFormat.SLIDES

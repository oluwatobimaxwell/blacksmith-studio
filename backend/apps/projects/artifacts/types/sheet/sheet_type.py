"""`SheetType` — rows and columns, not built yet."""

from typing import ClassVar

from apps.projects.artifacts.unbuilt_type import UnbuiltType
from apps.projects.models.enums.document_format import DocumentFormat

__all__ = ['SheetType']


class SheetType(UnbuiltType):
    format: ClassVar[str] = DocumentFormat.SHEET

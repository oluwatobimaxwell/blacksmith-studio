"""One folder per artifact type: its `ArtifactType`, and what else that type needs."""

from .canvas import CanvasWhiteboardType
from .data import DataType
from .design import DesignType
from .design_system import DesignSystemType
from .doc import DocType
from .file import FileType
from .page import PageType
from .sheet import SheetType
from .slides import SlidesType

__all__ = [
    'CanvasWhiteboardType',
    'DataType',
    'DesignSystemType',
    'DesignType',
    'DocType',
    'FileType',
    'PageType',
    'SheetType',
    'SlidesType',
]

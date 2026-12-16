"""One folder per artifact type: its `ArtifactType`, and what else that type needs."""

from .canvas import CanvasWhiteboardType
from .doc import DocType
from .file import FileType
from .page import PageType

__all__ = ['CanvasWhiteboardType', 'DocType', 'FileType', 'PageType']

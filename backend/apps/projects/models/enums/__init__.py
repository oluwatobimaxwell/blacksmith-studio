"""The projects app's model choices, one enum per file."""

from .artifact_suggestion_status import ArtifactSuggestionStatus
from .artifact_thread_status import ArtifactThreadStatus
from .content_origin import ContentOrigin
from .document_font import DocumentFont
from .document_format import DocumentFormat

__all__ = [
    'ArtifactSuggestionStatus',
    'ArtifactThreadStatus',
    'ContentOrigin',
    'DocumentFont',
    'DocumentFormat',
]

"""Writing one task as a document: added to a sprint, or changed, saved whole."""

from .task_document import TaskDocument
from .task_document_snapshot import TaskDocumentSnapshot

__all__ = ['TaskDocument', 'TaskDocumentSnapshot']

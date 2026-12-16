"""`ContentOrigin` — whether a document's content is the editor's own, or agent input still to be converted."""

from django.db import models

__all__ = ['ContentOrigin']


class ContentOrigin(models.TextChoices):
    #: Written by the type's editor, in the editor's own shape.
    NATIVE = 'native', 'Native'
    #: Agent input, kept as it was written; the editor converts it when it opens, and its first save stores the result.
    AGENT = 'agent', 'Agent'

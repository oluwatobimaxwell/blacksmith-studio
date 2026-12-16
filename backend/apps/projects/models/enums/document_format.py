"""`DocumentFormat` — what kind of artifact a document is: written words, a sheet, a deck, a board."""

from django.db import models

__all__ = ['DocumentFormat']


class DocumentFormat(models.TextChoices):
    DOC = 'doc', 'Doc'
    SHEET = 'sheet', 'Sheet'
    SLIDES = 'slides', 'Slides'
    WHITEBOARD = 'whiteboard', 'Whiteboard'
    DATA = 'data', 'Data'
    DESIGN = 'design', 'Design'
    DESIGN_SYSTEM = 'design_system', 'Design system'
    PAGE = 'page', 'Page'
    #: An uploaded file, kept as it was uploaded.
    FILE = 'file', 'File'

"""`DocumentFont` — the typeface a doc is read in."""

from django.db import models

__all__ = ['DocumentFont']


class DocumentFont(models.TextChoices):
    SANS = 'sans', 'Sans'
    SERIF = 'serif', 'Serif'
    MONO = 'mono', 'Mono'

from django.db import models

__all__ = ['DesignNoteState']


class DesignNoteState(models.TextChoices):
    """Open until fixed. The teammate marks a note addressed when it pushes the fix, for the reviewer to confirm."""

    OPEN = 'open', 'Open'
    ADDRESSED = 'addressed', 'Addressed'
    RESOLVED = 'resolved', 'Resolved'

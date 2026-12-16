from django.db import models

__all__ = ['DesignNoteWidth']


class DesignNoteWidth(models.TextChoices):
    """The width the page was shown at in the studio when the note was written."""

    DESKTOP = 'desktop', 'Desktop'
    TABLET = 'tablet', 'Tablet'
    PHONE = 'phone', 'Phone'

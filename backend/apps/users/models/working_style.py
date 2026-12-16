from django.db import models

__all__ = ['WorkingStyle']


class WorkingStyle(models.TextChoices):
    """How a developer wants the teammate in their studio to work with them."""

    #: The teammate does the work and keeps them posted. How it has always worked.
    BUILD = 'build', 'Build it for me'
    #: The teammate does the work and says why it chose what it did.
    EXPLAIN = 'explain', 'Explain as you go'
    #: The teammate stops at the parts worth learning and has the developer decide or write them.
    TEACH = 'teach', 'Teach me'

"""`CodebaseKind` — a codebase a code chat can show: its project's repository, or a Studio app."""

from django.db import models

__all__ = ['CodebaseKind']


class CodebaseKind(models.TextChoices):
    REPOSITORY = 'repository', 'Repository'
    APP = 'app', 'Studio app'

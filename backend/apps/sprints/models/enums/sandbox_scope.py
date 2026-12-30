"""`SandboxScope` — which of the workspace's sandboxes a chat's drawer lists."""

from django.db import models

__all__ = ['SandboxScope']


class SandboxScope(models.TextChoices):
    #: The chat's own project's.
    PROJECT = 'project', 'This project'
    #: Every other project of the workspace the reader can open.
    OTHERS = 'others', 'Other projects'
    #: Every project of the workspace the reader can open, the chat's included.
    WORKSPACE = 'workspace', 'Whole workspace'

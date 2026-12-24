"""`FlowActionKind` — what a Flow stage action does: starts an agent, sends an email, moves a ticket or keeps a
record."""

from django.db import models

__all__ = ['FlowActionKind']


class FlowActionKind(models.TextChoices):
    AGENT = 'agent', 'Agent'
    EMAIL = 'email', 'Email'
    MOVE = 'move', 'Move'
    RECORD = 'record', 'Record'
